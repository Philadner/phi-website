import { recordPhilTightnessSample } from "./_lib/philTightness.js"
import { createTightnessCronHandler } from "./_lib/tightnessCron.js"

export default createTightnessCronHandler("phil", recordPhilTightnessSample)
