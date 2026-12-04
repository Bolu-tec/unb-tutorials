# RFID Door Lock

### @explicitHints true

## Welcome @showdialog

In this activity, you will turn the UNB Development Board into a **card door lock**, like the ones that open a door when you tap your student card.

Your lock will:

1. Read the **ID** of any card you hold on the reader.
2. Open with a **tick** and a happy tune for **your** card only.
3. Stay locked with a **cross** and a low buzz for every other card.

| Part | Job |
|:---|:---|
| RFID reader | **Input**: reads the ID of the card on it |
| micro:bit screen | **Output**: the card ID, the tick, and the cross |
| Speaker (buzzer) | **Output**: the beeps |

Every RFID card has its own ID, a code like **A1B2C3D4**. No two cards have the same one.

## Wire it up @showdialog

**Parts:** Development Board, RC522 RFID reader (the blue board), its white card and blue key fob, seven female-to-female jumper wires.

The reader plugs into **mikroBUS socket A** (some boards label it **Click A**). Its pins are printed along one edge: **SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V**.

| RFID reader pin | mikroBUS socket A pin |
|:---|:---|
| **SDA** | **CS** |
| **SCK** | **SCK** |
| **MOSI** | **MOSI** |
| **MISO** | **MISO** |
| **IRQ** | *leave empty* |
| **GND** | **GND** |
| **RST** | **RST** |
| **3.3V** | **3.3V** |

All seven wires go to the **same side** of the socket, the side with **AN**, **RST** and **CS**. Read the labels printed beside the socket.

**Stay safe:**
- **Switch the board off and unplug it** while you wire, and ask your instructor to check your circuit before you power it again.
- The reader works on **3.3V only**. Never connect it to **+5V**: that can damage it.
- Keep the reader flat and away from metal. Metal under it stops it from reading cards.

## How to use this tutorial @showdialog

- Blocks are grouped by colour into **drawers** in the toolbox. The RFID blocks are in ``||UNBdevRFID:UNBdev.board RFID||``.
- Stuck? Click the **lightbulb** 💡 to see what your code should look like.
- Click **Next** when you finish a step.

## Step 1: Create the reader

Your program needs to know where the reader is plugged in.

From ``||UNBdevRFID:UNBdev.board RFID||``, drag ``||UNBdevRFID:set rfid to UNBdev.board RFID reader on mikroBUS A||`` into ``||basic:on start||``.

It makes a variable called **rfid**. Every other RFID block uses it. Check that the dropdown says **mikroBUS A**, the socket you wired.

#### ~ tutorialhint
The create block must be inside **on start**.

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
```

## Step 2: Check the wiring

Before you read any cards, make sure the board can talk to the reader.

1. From ``||logic:Logic||``, drag an ``||logic:if then else||`` block into **on start**, under the create block.
2. From ``||UNBdevRFID:UNBdev.board RFID||``, drop ``||UNBdevRFID:is rfid connected?||`` onto its **true**.
3. From ``||basic:Basic||``, put ``||basic:show icon||`` with the **tick** in the **then** part, and ``||basic:show icon||`` with the **cross** in the **else** part.

#### ~ tutorialhint
**is rfid connected?** goes in the **if**. The tick means the wiring works.

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
```

## Step 3: Test the wiring @showdialog

Download your program and look at the screen. The simulator does not have a real reader, so test it on the board.

1. Plug in the USB cable, switch the board **on**, and click **Download**.
2. A **tick** ✔ means the reader is wired correctly. Go to the next step.
3. A **cross** ✘ means the board cannot find the reader:
   - Switch the board off and check each of the seven wires against the table.
   - Check that the wires are in socket **A**, and that the dropdown in your create block says **mikroBUS A**.
   - Check that **3.3V** and **GND** are not swapped.
   - Switch the board on again and press the micro:bit's **reset** button to test again.

## Step 4: Show the card's ID

Now read a card. An **event** runs your code by itself each time a card is tapped, so you do not need a **forever** loop.

1. From ``||UNBdevRFID:UNBdev.board RFID||``, drag ``||UNBdevRFID:on rfid card scanned||`` onto the workspace. Keep it **separate** from **on start**.
2. From ``||music:Music||``, put ``||music:play tone Middle C for 1 beat||`` inside it. Change the tone to **High C** and the beat to **1/8**, for a short beep.
3. From ``||basic:Basic||``, add ``||basic:show string||`` under the tone.
4. Drag the **cardId** variable out of the event block and drop it onto the text in **show string**.

#### ~ tutorialhint
**cardId** is the ID of the card that was just tapped. Drag it from the top of the event block.

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
rfid.onCardDetected(function (cardId) {
    music.playTone(523, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

## Step 5: Find your card's ID @showdialog

Download your program and read your cards.

1. Click **Download**.
2. Hold the **white card** flat on the reader, closer than 3 cm. You hear a beep, and the card's ID scrolls across the screen. It has **8 characters**, made of the digits **0-9** and the letters **A-F**.
3. Tap it a few times and **write down** the ID. It is the same every time.
4. Tap the **blue fob** and write down its ID too. It is different.

The **white card** will be the key that opens your lock.

**Hard to read the ID?** It scrolls fast. Tap the card again to see it again, and watch carefully.
**No beep?** Hold the card still and flat on the reader, away from metal.

## Step 6: Store the key

Your lock needs to remember which card is the key.

1. From ``||variables:Variables||``, click **Make a Variable...** and name it **key**.
2. Drag ``||variables:set key to 0||`` into **on start**, under the **if then else**.
3. From ``||text:Text||``, drop an empty text block ``||text:" "||`` onto the **0**, and type your **white card's ID** inside it.

#### ~ tutorialhint
Use **your** card's ID from Step 5, in capital letters. This hint uses **A1B2C3D4**.

```blocks
let key = ""
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
key = "A1B2C3D4"
rfid.onCardDetected(function (cardId) {
    music.playTone(523, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

## Step 7: Open only for the key

Now decide what happens when a card is tapped: open for the key, stay locked for anything else.

1. Remove **show string** and the tone from **on rfid card scanned**.
2. From ``||logic:Logic||``, put an ``||logic:if then else||`` inside the event.
3. Drop ``||logic:0 = 0||`` onto its **true**. Drag **cardId** onto the left side and **key** onto the right side.
4. In the **then** part: ``||basic:show icon||`` with the **tick**, then ``||music:play tone||`` **High C** for **1/8** beat, then ``||music:play tone||`` **High G** for **1/4** beat.
5. In the **else** part: ``||basic:show icon||`` with the **cross**, then ``||music:play tone||`` **Low C** for **1** beat.
6. Under the **if then else**, still inside the event, add ``||basic:pause (ms) 1000||`` and ``||basic:clear screen||``.

#### ~ tutorialhint
**cardId = key** is true only for your white card. The pause keeps the tick or cross on screen for one second.

```blocks
let key = ""
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
key = "A1B2C3D4"
rfid.onCardDetected(function (cardId) {
    if (cardId == key) {
        basic.showIcon(IconNames.Yes)
        music.playTone(523, music.beat(BeatFraction.Eighth))
        music.playTone(784, music.beat(BeatFraction.Quarter))
    } else {
        basic.showIcon(IconNames.No)
        music.playTone(131, music.beat(BeatFraction.Whole))
    }
    basic.pause(1000)
    basic.clearScreen()
})
```

## Step 8: Try it out @showdialog

Your door lock is finished! Download it and test it.

1. Click **Download**. You see a **tick** when the reader is connected.
2. Tap the **white card**: a **tick** and a happy tune. The door is open.
3. Tap the **blue fob**: a **cross** and a low buzz. The door stays locked.
4. Ask a classmate to tap **their** card on your reader. It stays locked too.

**Not working?**
- **The white card shows a cross?** The ID in **set key to** does not match exactly. Check every character, and use capital letters.
- **Nothing happens when you tap?** Check that you see a tick at the start, then hold the card flat and still on the reader.
- **It reacts twice for one tap?** The card is at the edge of the reader's range. Hold it closer and still.
- **Warning triangle on a block?** Check that the create block is inside **on start**.
- **No sound?** The sound comes from the small speaker marked **Microbit Speaker**, next to the USB port. Check that it isn't covered.

## Step 9: Make One Change

Now that your lock works, make **one change** to the system.

Choose one:

- Let the **blue fob** open the door too: add a second ID, and use ``||logic:or||`` to accept either card.
- **Count** how many times the door was opened and show the total when you press **A+B**.
- Lock the reader for 10 seconds after **3 wrong cards** in a row, like a real security system.
- Store your **name** on the card with ``||UNBdevRFID:write "hello" to card on rfid||``, then greet whoever opens the door with ``||UNBdevRFID:rfid card text||``.

Test your change on the UNB Development Board.

```ghost
let opens = 0
let wrong = 0
let fob = ""
let key = ""
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
rfid.onCardDetected(function (cardId) {
    if (cardId == key || cardId == fob) {
        opens += 1
        basic.showString(rfid.readText())
    } else {
        wrong += 1
    }
})
input.onButtonPressed(Button.AB, function () {
    basic.showNumber(opens)
    rfid.writeText("hello")
    basic.showString(rfid.lastCardId())
})
fob = "A1B2C3D4"
opens = 0
wrong = 0
basic.pause(10000)
```

## Completion

🎉 Well done! You built an **access control** system. You used an **RFID reader** as an input, used an **event** to react to each card tap, and compared each card's **ID** with a stored **key** to decide who gets in. Real door locks, bus passes, and library cards work the same way.

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid#975a31aad826097adaefc3b0c946f2b73e3783be
```
