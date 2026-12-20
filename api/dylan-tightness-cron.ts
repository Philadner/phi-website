import { recordDylanTightnessSample } from "./_lib/dylanTightness.js"
import { createTightnessCronHandler } from "./_lib/tightnessCron.js"

export default createTightnessCronHandler("dylan", recordDylanTightnessSample)
