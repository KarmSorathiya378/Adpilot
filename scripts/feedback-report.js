import { createFeedback } from '../feedback.js'

const feedback = createFeedback()
console.log(JSON.stringify(feedback.report(), null, 2))
feedback.close()
