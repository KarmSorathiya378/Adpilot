"""Cinetic study.py subset used by tempo.py. See LICENSE and README.md."""
import json
import subprocess as sp

import numpy as np


def metadata(path, *, start=False):
    raw = sp.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "packet=pts_time,duration_time,flags:stream=width,height:stream_side_data=rotation",
            "-of",
            "json",
            str(path),
        ]
    )
    m = json.loads(raw)
    if not m.get("streams") or not m.get("packets"):
        raise ValueError("Provide a local movie with a readable picture track.")
    st = m["streams"][0]
    w, h = int(st["width"]), int(st["height"])
    if any(int(r.get("rotation", 0)) % 180 for r in st.get("side_data_list", [])):
        w, h = h, w
    # A stream-copy trim can retain an earlier keyframe and its dependencies.
    # FFmpeg decodes that preroll but never presents packets flagged discard.
    packets = [p for p in m["packets"] if "D" not in p.get("flags", "")]
    if not all("pts_time" in p for p in packets):
        raise ValueError("This video needs presentation timestamps on each picture.")
    times = np.sort([float(p["pts_time"]) for p in packets])
    if len(times) < 2 or np.any(np.diff(times) <= 0):
        raise ValueError("Need distinct ordered timestamps for at least two frames.")
    last = max(packets, key=lambda p: float(p["pts_time"]))
    tail = float(last.get("duration_time") or 0) or float(np.median(np.diff(times)))
    result = ((w, h), times - times[0], float(times[-1] - times[0] + tail))
    return (*result, float(times[0])) if start else result


def read(path, size):
    """Stream in presentation order. Never store the full frame sequence."""
    w, h = size
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-threads",
        "2",
        "-i",
        str(path),
        "-map",
        "0:v:0",
        "-an",
        "-filter_threads",
        "1",
        "-vf",
        f"scale={w}:{h}:flags=area,format=bgr24",
        "-fps_mode",
        "passthrough",
        "-f",
        "rawvideo",
        "-",
    ]
    with sp.Popen(cmd, stdout=sp.PIPE) as p:
        try:
            while True:
                buf = p.stdout.read(w * h * 3)
                if not buf:
                    break
                if len(buf) != w * h * 3:
                    raise ValueError("Unexpected partial decoded frame.")
                yield np.frombuffer(buf, np.uint8).reshape((h, w, 3))
            if p.wait():
                raise RuntimeError("FFmpeg could not decode the full video.")
        finally:
            if p.poll() is None:
                p.kill()


def _nearest(times, t):
    j = int(np.searchsorted(times, t))
    if j == 0 or j == len(times):
        return min(j, len(times) - 1)
    return j - 1 if t - times[j - 1] <= times[j] - t else j
