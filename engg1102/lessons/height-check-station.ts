/**
 * Riverside Smart Dimension Check Station: mystery system program
 *
 * Flash this onto the station's UNB Development Board. Students then test
 * the physical station to work out its rules.
 *
 * Extensions (add in MakeCode before pasting this into the JavaScript view):
 *   - unbdev-board  github:UNB-ECE/pxt-unbdev-board#22ed7d76838be66d456de13efc1604b1037dbefe
 *   - i2cLCD1602    github:makecode-extensions/i2cLCD1602
 *
 * Wiring (same pins as the other ENGG 1102 activities):
 *   | Part                        | Connects to                                | Pin       |
 *   |-----------------------------|--------------------------------------------|-----------|
 *   | Sensor Trig                 | P0 terminal                                | P0        |
 *   | Sensor Echo                 | P8 terminal                                | P8        |
 *   | Sensor VCC / GND            | 3.3V / GND terminals                       |           |
 *   | Servo gate                  | Servo 2 (middle) header; leave P1 terminal empty | P1  |
 *   | Red light (Fail)            | BLiXel 1 (on-board RGB LEDs)               |           |
 *   | Yellow light (checking)     | BLiXel 3 (on-board RGB LEDs)               |           |
 *   | Green light (Pass)          | BLiXel 5 (on-board RGB LEDs)               |           |
 *   | LCD 1602 (I2C) SDA / SCL    | P20 / P19                                  | P19, P20  |
 *   | LCD VCC / GND               | +5V / GND pins of Servo 1 or Servo 3 header|           |
 *   | Speaker                     | micro:bit built-in speaker                 |           |
 *
 * LCD power: use only the +5V (red-wire) and GND (brown/black) pins of a free
 * servo header and leave its S pin empty. Servo 2 is taken by the gate.
 * The servo headers get 5V from the power adapter, not USB, so the adapter
 * must be on. On 3.3V the LCD text is faint at every contrast setting.
 * Run lcd-test.ts first to check the LCD and find its address.
 *
 * Sensor placement: mount the HC-SR04 above the station, pointing straight
 * DOWN at the floor, directly above the spot where objects sit, 12-19 cm
 * above the floor. HC-SR04 sensors can't measure closer than about 2-3 cm,
 * so keep the top of the tallest object at least 3 cm below the sensor.
 *
 * How the height is measured (based on an Arduino HC-SR04 height meter):
 *   1. Every 100 ms (MEASURE_INTERVAL_MS) the sensor pings once.
 *      height = sensor height - distance to the object, kept between 0 and
 *      the sensor height. Distances are in mm: echo time (us) x 0.343 / 2.
 *      A ping with no echo (30 ms timeout) does not count as an error: it
 *      reuses the last steady height.
 *   2. The median of the last 3 heights removes single stray echoes.
 *      (Added: on its own, the Kalman filter spreads one stray echo over
 *      several readings, enough to flash "Object detected".)
 *   3. A Kalman filter smooths the readings (noise 2, error 2, q 0.1).
 *      Its estimation error is kept at 0.5 or more (KF_MIN_ERR); in the
 *      Arduino library it shrinks while nothing changes, until the filter
 *      barely follows a new object.
 *   4. Stability: a reading within 20 mm (MAX_STABLE_MM) of the shown height
 *      updates it straight away. A bigger change (an object put in or taken
 *      out) is accepted once 3 readings in a row (JUMP_COUNT) agree on it,
 *      so a single stray echo can't make the height jump.
 *      (The Arduino original never moved its stored height on a big change,
 *      so the display got stuck after any change of more than 20 mm.)
 * The sensor height is measured on the empty station at power-up. To use a
 * fixed height instead, like the Arduino original, set SENSOR_HEIGHT_MM.
 *
 * An object counts as "there" once 3 readings in a row (after the median)
 * are at least 8 mm high, so stray echoes can't fake one.
 *
 * Checking the sensor: open MakeCode's Data Viewer ("Show data Device")
 * while the board is plugged in by USB. It plots "raw", "filtered" and
 * "height" (all in mm) live. Put an object under the sensor: "height"
 * should step up to the object's height and stay there.
 *
 * Before every ping the program waits until the sensor's Echo line is low,
 * so the sensor has finished listening for the last ping (some sensors keep
 * listening for up to ~200 ms after a missed echo).
 * Trig sits on P0 because the micro:bit can also send tones to P0. Trig is an
 * output, so a tone there would only fire stray pings, and the program turns
 * P0 audio off anyway (tones play on the built-in speaker; needs a micro:bit
 * V2). An Echo wire on P0 would have the micro:bit and the sensor both
 * driving the same pin.
 *
 * The check (printed B): 20 pings (about 2 s), then the NEAREST distance
 * that at least 4 of them agree on (within 3 mm) gives the height.
 * Why the nearest: an HC-SR04 sometimes notices a weak echo one or more
 * sound waves late (about 4 mm each), which only ever makes the distance
 * longer. One object can then give two groups of readings about 1 cm apart
 * (for example 6.6 and 5.4 cm); the nearest group is the true one, so the
 * same object now gives the same reading every time. Calibration uses the
 * same rule for the floor. (The filtered height is used for the live
 * display and for noticing objects, not for the verdict.)
 *   - No echo at all during the check: "No echo / Press B again", gate shut.
 *   - No 4 readings agree (object moving): "Unstable / Hold still", gate shut.
 * No echo for 2 s in a row (NO_ECHO_LIMIT) anywhere: the gate closes, any
 * verdict is cancelled and the LCD shows "No echo / Check sensor".
 *
 * Result: the LCD shows only "Pass" or "Fail", never the measurement, so
 * students have to work out the rule from which objects pass.
 * Rule: PASS when the height, rounded to the nearest whole cm, is <= the
 * height limit. With the 6 cm limit, objects up to about 6.4 cm pass.
 * The limit starts at 6 cm on every power-up; the instructor can change it
 * with printed A (see Buttons).
 *
 * Status lights (on-board BLiXels, like a traffic light):
 *   - Yellow (BLiXel 3): checking ("Measuring...").
 *   - Green (BLiXel 5): Pass, gate open.
 *   - Red (BLiXel 1): Fail, gate shut. Red also shows a fault (No echo,
 *     Unstable, Sensor error), as the gate stays shut then too.
 *   - All off: Ready, calibrating, or object detected and waiting for B.
 *
 * Setup: power on with the station EMPTY. The program measures the empty
 * station first (calibration), then shows "Ready".
 *
 * Buttons (the A and B labels on the board are swapped):
 *   - Button.A (printed B): check the object in the station.
 *   - Button.B (printed A), instructor use:
 *       station empty                     -> recalibrate
 *       object checked (Pass/Fail shown)  -> make that object's height the new limit
 */

// ---------------- Limit ----------------
const DEFAULT_HEIGHT_LIMIT_CM = 6
let heightLimit = DEFAULT_HEIGHT_LIMIT_CM

// ---------------- Pins ----------------
const TRIG = DigitalPin.P0          // sensor Trig
const ECHO = DigitalPin.P8          // sensor Echo
const GATE_SERVO = AnalogPin.P1     // Servo 2 header
const RED_BLIXEL = UNBdevBLiXelIndex.One
const YELLOW_BLIXEL = UNBdevBLiXelIndex.Three
const GREEN_BLIXEL = UNBdevBLiXelIndex.Five
// LCD: I2C on P19 (SCL) / P20 (SDA)
const LCD_ADDR = 39                 // 0x27; use 63 (0x3F) if lcd-test.ts shows "3F"

// ---------------- Sensor settings (mm) ----------------
const SENSOR_HEIGHT_MM = 0          // 0 = measure the empty station at power-up; or the sensor's height above the floor in mm (e.g. 190)
const MEASURE_INTERVAL_MS = 100     // one ping every 100 ms
const PULSE_TIMEOUT_US = 30000      // no echo within 30 ms (~5 m) counts as a timeout
const MAX_STABLE_MM = 20            // a reading within this of the shown height is a small change
const STABLE_COUNT = 1              // small changes are accepted after this many readings
const JUMP_COUNT = 3                // a big change is accepted after this many readings in a row agree on it
const KF_MEASURE_ERR = 2            // Kalman filter: measurement noise
const KF_ESTIMATE_ERR = 2           // Kalman filter: starting estimation error
const KF_Q = 0.1                    // Kalman filter: process noise
const KF_MIN_ERR = 0.5              // Kalman filter: smallest estimation error, so it keeps following changes
const NO_ECHO_LIMIT = 20            // timeouts in a row (2 s) before "No echo / Check sensor"
const CAL_PINGS = 20                // pings for calibration (nearest group of agreeing echoes)
const CAL_MIN_ECHOES = 5            // calibration fails with fewer echoes than this
const ECHO_BUSY_MAX_MS = 250        // longest wait for the sensor to stop listening (Echo line low) before the next ping

// ---------------- Station settings ----------------
const GATE_CLOSED_DEG = 0
const GATE_OPEN_DEG = 90
const PRESENT_MM = 8                // height of at least this counts as "object" (a flat LEGO brick is ~11 mm)...
const PRESENT_READINGS = 3          // ...in this many readings in a row
const EMPTY_LOOPS_TO_RESET = 10     // empty readings in a row (~1 s) before resetting
const CHECK_PINGS = 20              // pings per check (~2 s)
const CLUSTER_MIN = 4               // a distance counts if at least this many pings agree on it...
const CLUSTER_MM = 3                // ...within this many mm
// Fixed-error correction, subtracted from every measured height. Measure an
// object of known height; if the station reads 12 mm too tall, set 12.
// A negative number corrects a reading that is too small.
const HEIGHT_CORRECTION_MM = 0

// ---------------- State ----------------
const S_READY = 0
const S_PRESENT = 1
const S_ACCEPTED = 2
const S_REJECTED = 3
const S_CHECK_FAILED = 4            // object present, but the last check gave no height

let state = S_READY
let sensorHeightMm = 0              // distance from the sensor to the empty floor (0 = not calibrated)
let emptyCount = 0
let seenCount = 0                   // readings in a row that saw an object
let checkRequested = false
let instructorRequested = false
let lastHeight = 0                  // last checked height, whole cm (approximate)

// Measurement state
let currentHeight = 0               // steady height shown/used, mm
let lastStableHeight = -1           // -1 = no reading yet
let stabilityCounter = 0
let jumpCounter = 0
let jumpValue = 0
let timeoutsInRow = 0
let lastPingMm = 0                  // distance from the last ping, mm (0 = no echo)
let noEchoShown = false             // the "No echo / Check sensor" message is showing
let lastMeasureTime = 0
let kfErrEstimate = KF_ESTIMATE_ERR
let kfLastEstimate = 0
let recent: number[] = []           // last 3 heights, for the median
let lastMedian = 0                  // median of the last 3 heights, mm

// ---------------- Sensor ----------------
// Wait until the sensor has finished listening for an earlier ping: it holds
// its Echo line high while it listens. Gives up after ECHO_BUSY_MAX_MS, so a
// stuck Echo wire can't freeze the program.
function waitSensorQuiet() {
    let start = control.millis()
    while (pins.digitalReadPin(ECHO) == 1 && control.millis() - start < ECHO_BUSY_MAX_MS) {
        basic.pause(1)
    }
}

// One ping: distance in mm, or 0 if no echo came back within PULSE_TIMEOUT_US
function pingMm(): number {
    waitSensorQuiet()
    pins.digitalWritePin(TRIG, 0)
    control.waitMicros(5)
    pins.digitalWritePin(TRIG, 1)
    control.waitMicros(10)          // 10 us trigger pulse
    pins.digitalWritePin(TRIG, 0)
    let duration = pins.pulseIn(ECHO, PulseValue.High, PULSE_TIMEOUT_US)
    return Math.round(duration * 0.343 / 2)    // sound: 0.343 mm/us, there and back
}

// Height from one ping, in mm. No echo: reuse the last steady height.
function measureHeight(): number {
    let distance = pingMm()
    lastPingMm = distance
    if (distance == 0) {
        timeoutsInRow += 1
        return lastStableHeight == -1 ? 0 : lastStableHeight
    }
    timeoutsInRow = 0
    return Math.constrain(sensorHeightMm - distance, 0, sensorHeightMm)
}

// Median of the last 3 heights: one stray echo can't get past it
function median3(value: number): number {
    recent.push(value)
    if (recent.length > 3) recent.shift()
    let sorted = recent.slice(0)
    sorted.sort((a, b) => a - b)
    // With only 2 readings so far, take the lower: a stray can't win
    return sorted[Math.idiv(sorted.length - 1, 2)]
}

// Kalman filter (same maths as the Arduino SimpleKalmanFilter library).
// The estimation error is kept at KF_MIN_ERR or more: the library lets it
// shrink towards 0 while nothing changes, and the filter then barely moves
// when a new object arrives.
function kalmanUpdate(measurement: number): number {
    let gain = kfErrEstimate / (kfErrEstimate + KF_MEASURE_ERR)
    let estimate = kfLastEstimate + gain * (measurement - kfLastEstimate)
    kfErrEstimate = (1 - gain) * kfErrEstimate + Math.abs(kfLastEstimate - estimate) * KF_Q
    if (kfErrEstimate < KF_MIN_ERR) kfErrEstimate = KF_MIN_ERR
    kfLastEstimate = estimate
    return estimate
}

// Steady height: small changes go straight through; a big change only once
// JUMP_COUNT readings in a row agree on it
function processStableValue(newValue: number): number {
    if (lastStableHeight == -1) {
        lastStableHeight = newValue
        return newValue
    }
    if (Math.abs(newValue - lastStableHeight) <= MAX_STABLE_MM) {
        jumpCounter = 0
        stabilityCounter += 1
        if (stabilityCounter >= STABLE_COUNT) {
            lastStableHeight = newValue
            stabilityCounter = 0
        }
        return lastStableHeight
    }
    // Big change: count readings in a row that agree on the new height
    stabilityCounter = 0
    if (jumpCounter > 0 && Math.abs(newValue - jumpValue) <= MAX_STABLE_MM) {
        jumpCounter += 1
    } else {
        jumpCounter = 1
    }
    jumpValue = newValue
    if (jumpCounter >= JUMP_COUNT) {
        lastStableHeight = newValue
        jumpCounter = 0
    }
    return lastStableHeight
}

// Start the filters again from an empty station
function resetMeasurement() {
    kfErrEstimate = KF_ESTIMATE_ERR
    kfLastEstimate = 0
    lastStableHeight = -1
    stabilityCounter = 0
    jumpCounter = 0
    currentHeight = 0
    timeoutsInRow = 0
    noEchoShown = false
    recent = []
    seenCount = 0
}

// One measurement, every MEASURE_INTERVAL_MS: ping, filter, steady height
function measureStep() {
    let wait = MEASURE_INTERVAL_MS - (control.millis() - lastMeasureTime)
    if (wait > 0) basic.pause(wait)
    lastMeasureTime = control.millis()
    let raw = measureHeight()
    lastMedian = median3(raw)
    let filtered = Math.round(kalmanUpdate(lastMedian))
    currentHeight = processStableValue(filtered)
    // Live readings for the MakeCode Data Viewer
    serial.writeValue("raw", raw)
    serial.writeValue("filtered", filtered)
    serial.writeValue("height", currentHeight)
}

// ---------------- Outputs ----------------
// Pad (or cut) to the LCD's 16 columns, so a new line fully covers the old one
function lcdPad(s: string): string {
    while (s.length < 16) s += " "
    return s.substr(0, 16)
}

// Writes over both lines without clearing first, so the screen doesn't flicker
function lcdLines(line1: string, line2: string) {
    I2C_LCD1602.ShowString(lcdPad(line1), 0, 0)
    I2C_LCD1602.ShowString(lcdPad(line2), 0, 1)
}

// Status lights, like a traffic light: red = BLiXel 1 (Fail or fault),
// yellow = BLiXel 3 (checking), green = BLiXel 5 (Pass).
// Black turns a BLiXel off (clear is unreliable on this board).
function setLights(red: boolean, yellow: boolean, green: boolean) {
    UNBdevBLiXel.setPixel(RED_BLIXEL, UNBdevBLiXel.colour(red ? UNBdevBLiXelColour.Red : UNBdevBLiXelColour.Black))
    UNBdevBLiXel.setPixel(YELLOW_BLIXEL, UNBdevBLiXel.colour(yellow ? UNBdevBLiXelColour.Yellow : UNBdevBLiXelColour.Black))
    UNBdevBLiXel.setPixel(GREEN_BLIXEL, UNBdevBLiXel.colour(green ? UNBdevBLiXelColour.Green : UNBdevBLiXelColour.Black))
}

function closeGate() {
    pins.servoWritePin(GATE_SERVO, GATE_CLOSED_DEG)
}

function openGate() {
    pins.servoWritePin(GATE_SERVO, GATE_OPEN_DEG)
}

function toneAccept() {
    music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
    music.playTone(Note.G5, music.beat(BeatFraction.Quarter))
}

function toneReject() {
    music.playTone(Note.C, music.beat(BeatFraction.Half))
}

function toneError() {
    music.playTone(Note.C5, music.beat(BeatFraction.Sixteenth))
    basic.pause(60)
    music.playTone(Note.C5, music.beat(BeatFraction.Sixteenth))
    basic.pause(60)
    music.playTone(Note.C5, music.beat(BeatFraction.Sixteenth))
}

// ---------------- Behaviour ----------------
function goReady() {
    state = S_READY
    emptyCount = 0
    setLights(false, false, false)
    closeGate()
    lcdLines("Ready", "Put object in")
    basic.showIcon(IconNames.SmallDiamond)   // ready: waiting for an object
}

// Measure the empty station: the distance from the sensor to the floor
function calibrate() {
    setLights(false, false, false)
    closeGate()
    lcdLines("Calibrating...", "Keep empty")
    basic.showString("C")                    // calibrating
    basic.pause(500)
    if (SENSOR_HEIGHT_MM > 0) {
        sensorHeightMm = SENSOR_HEIGHT_MM    // fixed height, no measuring
    } else {
        let values: number[] = []
        for (let i = 0; i < CAL_PINGS; i++) {
            let d = pingMm()
            if (d > 0) values.push(d)
            basic.pause(MEASURE_INTERVAL_MS)
        }
        // Same rule as the check: the nearest group of agreeing readings
        let floor = values.length < CAL_MIN_ECHOES ? 0 : nearestCluster(values)
        if (floor == 0) {
            // Hardly any echoes, or none that agree: likely a wiring or power fault
            sensorHeightMm = 0
            lcdLines("Sensor error", "Check sensor")
            basic.showString("E")
            toneError()
            return
        }
        sensorHeightMm = Math.round(floor)
    }
    resetMeasurement()
    goReady()
}

// The nearest distance that at least CLUSTER_MIN readings agree on (within
// CLUSTER_MM), averaged; 0 if there is none.
// An HC-SR04 sometimes notices a weak echo one or more sound waves late
// (about 4 mm of distance each). That only ever makes a distance LONGER, so
// one object can give two groups of readings about a centimetre apart, and
// the nearest group is the true one. Picking it every time makes the same
// object give the same reading every time.
function nearestCluster(values: number[]): number {
    values.sort((a, b) => a - b)
    for (let i = 0; i < values.length; i++) {
        let n = 0
        let total = 0
        for (let j = i; j < values.length && values[j] - values[i] <= CLUSTER_MM; j++) {
            n += 1
            total += values[j]
        }
        if (n >= CLUSTER_MIN) return total / n
    }
    return 0
}

// The dimension check: CHECK_PINGS pings, then judge the nearest agreeing group
function checkObject() {
    lcdLines("Measuring...", "Hold still")
    setLights(false, true, false)            // yellow: checking
    let distances: number[] = []
    for (let i = 0; i < CHECK_PINGS; i++) {
        measureStep()
        if (lastPingMm > 0) distances.push(lastPingMm)
    }
    if (distances.length == 0) {
        // No echo during the whole check: never judge a height we didn't measure
        checkFailed("No echo", "Press B again")
        basic.showIcon(IconNames.Square)
        toneError()
        return
    }
    let distance = nearestCluster(distances)
    if (distance == 0) {
        // No group of readings agrees: the object was moving
        checkFailed("Unstable", "Hold still/retry")
        basic.showIcon(IconNames.Square)
        toneError()
        return
    }
    let height = sensorHeightMm - distance - HEIGHT_CORRECTION_MM
    if (height < 0) height = 0
    // Rounded to the nearest whole cm before comparing with the limit
    lastHeight = Math.round(height / 10)
    showVerdict()
}

// The check gave no height: gate shut, red light, message on the LCD.
// No verdict is kept, so the instructor button can't save it as a limit.
// The object can be checked again.
function checkFailed(line1: string, line2: string) {
    state = S_CHECK_FAILED
    closeGate()
    setLights(true, false, false)        // red: no verdict, gate shut
    lcdLines(line1, line2)
}

// Decide and show Pass or Fail: the height must be within the limit
function showVerdict() {
    // Only "Pass" or "Fail": no measurement on the screen, so students have
    // to work out the rule from which objects pass
    if (lastHeight <= heightLimit) {
        lcdLines("Pass", "")
        state = S_ACCEPTED
        setLights(false, false, true)        // green: Pass
        openGate()
        toneAccept()
        basic.showIcon(IconNames.Yes)        // accepted
    } else {
        lcdLines("Fail", "")
        state = S_REJECTED
        setLights(true, false, false)        // red: Fail
        closeGate()
        toneReject()
        basic.showIcon(IconNames.No)         // rejected
    }
}

// Make the object just measured the new limit
function saveLimit() {
    heightLimit = lastHeight
    lcdLines("Limit saved", "")
    basic.showString("L") // new limit saved
    basic.pause(500)
    showVerdict() // back to the verdict; this object now passes
}

// Check button: code Button.A = the button printed "B" on the board
input.onButtonPressed(Button.A, function () {
    checkRequested = true
})

// Instructor button: code Button.B = the button printed "A" on the board
input.onButtonPressed(Button.B, function () {
    instructorRequested = true
})

// ---------------- Start ----------------
UNBdevBLiXel.setBrightness(20)
UNBdevBLiXel.setAll(UNBdevBLiXel.colour(UNBdevBLiXelColour.Black))
I2C_LCD1602.LcdInit(LCD_ADDR)
I2C_LCD1602.BacklightOn()
// Tones only on the built-in speaker (micro:bit V2), never on P0: a tone on
// the Trig pin would fire the sensor over and over.
pins.setAudioPinEnabled(false)
pins.digitalWritePin(TRIG, 0)
calibrate()

basic.forever(function () {
    if (instructorRequested) {
        instructorRequested = false
        checkRequested = false
        if (state == S_ACCEPTED || state == S_REJECTED) {
            saveLimit()         // a Pass/Fail verdict is showing
        } else if (state == S_READY || sensorHeightMm == 0) {
            calibrate()         // station empty, or calibration failed
        } else {
            toneError()         // object present but not measured yet: check it first
        }
        return
    }
    if (sensorHeightMm == 0) {
        // Calibration failed. Wait for the instructor button to retry.
        checkRequested = false
        basic.pause(100)
        return
    }

    measureStep()

    if (timeoutsInRow >= NO_ECHO_LIMIT) {
        // No echo for 2 s: the height can't be trusted any more
        if (!noEchoShown) {
            noEchoShown = true
            closeGate()
            setLights(true, false, false)
            // Invalidate an old verdict so the instructor cannot save a stale result
            state = S_PRESENT
            emptyCount = 0
            lcdLines("No echo", "Check sensor")
            basic.showIcon(IconNames.Square)
        }
        checkRequested = false
        return
    }
    if (noEchoShown) {
        // Echoes are back: replace the "No echo" message
        noEchoShown = false
        if (state == S_PRESENT) lcdLines("Object detected", "Press B to check")
    }
    // An object counts as there once PRESENT_READINGS readings in a row see
    // it, so two stray echoes in a row can't fake one
    if (lastMedian >= PRESENT_MM) {
        seenCount += 1
    } else {
        seenCount = 0
    }
    let present = seenCount >= PRESENT_READINGS

    // Take the press now, so one that arrives during the checks below isn't lost
    let wantCheck = checkRequested
    checkRequested = false

    if (state == S_READY) {
        if (present) {
            state = S_PRESENT
            emptyCount = 0
            setLights(false, false, false)    // off: red would look like Fail
            lcdLines("Object detected", "Press B to check") // printed B = code Button.A
            basic.showIcon(IconNames.Square)  // object detected: press to check
            if (wantCheck) checkObject()      // pressed just as the object arrived
        } else if (wantCheck) {
            toneError() // pressed with nothing in the station
        }
    } else {
        if (present) {
            emptyCount = 0
            // Re-check is allowed, so students can rotate the object and try again
            if (wantCheck) {
                checkObject()
            }
        } else {
            emptyCount += 1
            if (emptyCount >= EMPTY_LOOPS_TO_RESET) {
                goReady()
            } else if (wantCheck) {
                // The object flickered out for a moment: keep the press
                // until it is seen again (or the station resets)
                checkRequested = true
            }
        }
    }
})
