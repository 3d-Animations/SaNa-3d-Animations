# Standing instructions for SaNa-3d-Animations

Read this before changing anything. The owner writes short messages in simple English.

## Project
- A book of 3D play games for young children, played by touch or mouse.
- Repository: https://github.com/3d-Animations/SaNa-3d-Animations
- Live app: https://3d-animations.github.io/SaNa-3d-Animations/ (GitHub Pages, branch main, root)
- Verify the organization, repository, branch, and Pages URL before packaging or publishing. SaNa 3D Animations and SaNaToddler are separate projects. SaNaToddler belongs to https://github.com/SaNaToddler/sanatoddler.github.io and is served at https://sanatoddler.github.io/.
- Keep standalone tests in a separate folder on a dedicated local origin. Publish after the owner authorizes publication.
- Keep the bundled Three.js library, game modules, game assets and routes when changing the shared UI.
- Authorized releases go only to the verified organization repository on main. GitHub Pages publishes from main. Check that the live version and the changed game files match the release after each deployment.
- The welcome and book shelf use the owner's SaNaToddler layout, colors and control placement as the visual reference. Use the SaNa 3D mascot and book catalogue. Reference: https://sanatoddler.github.io/

## How to work
- Big or unclear change: first say what you understood, and wait for a yes. Small clear change: just do it.
- Reply in short, plain English. Give upload steps with each release.
- Test in a browser at computer and phone size. Say what was not tested.
- Keep existing functions unless the owner asks to remove them.

## Background deployment and testing

- Run browser previews, web tests, organization deployments, and live verification in headless browsers or hidden tabs. Use the command line or CI where available.
- Keep the owner's foreground windows and input available. Report progress, blockers, and results in chat. Request the owner's input when a required step needs manual control.

## Every release
1. Change the files. Run `python3 release.py` (next version: 0.01, 0.02, ...). It rewrites version.js.
2. Add a line under "Versions" below, then zip with one top folder carrying the number:
   zip `SaNa-3d-V-x.xx.zip` containing folder `SaNa-3d-V-x.xx/`
3. Each release is a new zip. Never reuse an old zip name, so nothing is overwritten.
4. The owner opens the version folder and uploads what is inside it (not the folder itself).

## Updates and offline (keep working)
- Show "Live V-x.xx" online, "Offline V-x.xx" when the site does not answer in 3 seconds.
- Play from the saved copy. Download only changed files. Keep the cache and saved pictures.
- Show download percentage as a circle in the middle of the Update button. Never restart during play.

## Play
- One play mode: tap ground to walk (tap the character to stop), slide body to move, slide head/arm/leg to move it,
  slide empty space to turn all the way round.
- Characters are dragged from the top row; several share one land; each has its own size, speed and colour.
- Tap a character: rectangle with corner handles to resize; tap outside to set, or it hides after 3 seconds without a touch.
- Home screen icon is the owner's robot puppy (assets/app-*.png).
- Two corners of the rectangle resize, the two marked corners turn the character like a wheel.
- Roam button: everyone, or only the chosen one, walks about by itself; holding a character makes it wait.
- Characters are real three.js 3D models, not flat pictures.
- Settings has walk speed and size. Demo shows kids all functions. New starts again.
- Background drop-down beside the home button (not in Settings). Remember the choice. Own pictures are saved in the app.
- Welcome page: health tips, install and offline instructions, Listen button, Share button, Uninstall steps, how to get a new update.
- Each character walks in its own way, with its own step sound and spoken lines (walking has step sounds only, one friend at a time in turns; spoken lines only when the child carries or turns a friend).
- Make it lively and friendly: sounds (with off button), stars, gentle movement.

## Layout (standing rule: every page, now and later)
Applies to every device and both orientations.
- Fill each row before starting a new one. No free space beside one row while the next item sits on a new row.
- Never leave a single button or picture alone on a row when it can share one. Let items flow together and grow to fill the width.
- The play area (canvas) comes first: keep headers and toolbars as short as possible; text such as tips takes only leftover room.
- New corrections and updates from the owner are written into this file.
- Check new pages at 1366x720, 1920x960, 390x780, 360x640, 780x360 and 640x360.

## Tab colours (standing rule)
- Every tab has a coloured background; a tab that switches between states shows a different colour for each.

## Content rules
- A picture the owner sends that resembles a known hero: keep the colours and idea, change the face, badge and other signature shapes.
- Our own characters only. No Marvel, DC or other owned characters, pictures or look-alikes.
- No photos of real children in this public app without the owner confirming the parents agree.

## Versions
- V-0.01: versions, Live/Offline, auto update, welcome instructions, background drop-down with saved pictures.
- V-0.02: this instructions file; versioned zip and folder. No change to play.
- V-0.03: Roam (everyone or one); turn corners on the selection rectangle; Share on the welcome page.
- V-0.04: own walking style, loud step sounds and voice for each character.
- V-0.05: robot puppy app icon; selection rectangle hides after 3 seconds.
- V-0.06: welcome page has Uninstall steps and new update instructions.
- V-0.07: welcome page explains "App update available" on PC and laptop.

## Game books and sharing
- The welcome page is one screen (no scrolling) that shows game books as covers; the last cover is always a blank "Coming soon". The page inside a book uses the same main title, covers and "Coming soon" book.
- Add a book, or a game inside a book, in `books.js`, then run `release.py`. The covers, book pages and WhatsApp card come from it. Also add it to the About window in `index.html`.
- First book: "Super Robots" (exactly these words, nothing else in the name).
- Game controls stay together as ten buttons, in this order: Body, Joints, Parts, Speed, Walk (one tab: Alone walk, Group walk, stop; says Stop while dancing), Dance, Reset, Clone, Remove, Sound (Music, Walk sounds).
- Send only the link. No long message above it (owner's choice, V-0.09).
- Card and welcome page use this app's robot puppy logo, never the SaNaToddler logo.
- Share panel also has a QR code (`assets/share-qr.png`, opens the app's address). Make a new one only if the address changes.

- V-0.08: share sends a message listing the games, with a puppy picture card, link and QR code.
- V-0.09: share sends only the link; card and welcome picture use the robot puppy logo.
- V-0.10: book-cover welcome page with About; one row of six game buttons; music; Reset stands everyone apart; Roam and size buttons removed.
- V-0.11: book renamed to "Super Robots".
- Book covers: glossy art with no text in the picture; the title pill and sub title band are drawn by the page. "Super Robots" has sub title "Walking Robots".
- V-0.12: new glossy Super Robots cover made from the app's own 3D characters.
- V-0.12: All walk button added to the game row.
- V-0.12: in All walk the Speed button sets one speed for everyone.
- V-0.13: Speed label, Alone walk / Group walk toggle and a Stop button.
- V-0.14: packed top buttons on all screens for a bigger play area; Tab words rule: every tab uses the same font size and the same bold weight.

Cover rule: the "Coming soon" book uses the same cover style as the first book, with the green farm land picture.

Layout rule added.
- V-0.15: in Group walk the friends speak one after another; steps and music give way to the voice.
- V-0.16: the Speed tab shows the word in use (Slow, Medium, Normal, Fast), no emoji; taps go round in that order.
- V-0.17: the Stop tab toggles to Walk (same walk mode again); new own character Eagle Man with big wings.
- V-0.17: new own Bee friend. Eagle Man, Sky Sana and Bee fly anywhere on the screen, high or low, and turn when anything is in the way: a friend, the top buttons, a side of the screen or the grass; in the Sky picture also the sun, moon, planets, satellites and rocket (clouds are soft).
- V-0.18: new own friends Gold Guard and Dino Bot; Remove tab; speeds step by equal ratios (x1.6) and legs and wings keep the same time.
- V-0.18: every tab has its own colour and changes colour when it switches; Kitty friend; Clone tab repeats the chosen friend.
- V-0.19: the page inside a book shows the same cover, titles and "Coming soon" book as the welcome page.
- V-0.20: All tab places every friend at once, each in its own place.
- V-0.21: the All tab says "All Friends" in words, no emoji.
- V-0.22: Dance tab gives a different dance and tab colour on each tap, repeating round the eight dances; Stop ends it.
- V-0.23: walking is step sounds only, each friend its own, heard in turns; tips bar hidden in walk modes; background tab says "Upload Image".
- V-0.24: walking is one tab only: Walk, then Alone walk, then Group walk, then stop. No separate Stop tab.
- V-0.25: the scrolling tips bar is always in the third row on every device and orientation, also while walking; extra tabs use the third row too and the bar fills the rest (standing rule).
- V-0.26: in every dance each friend makes a full turn now and then, at random moments.
- V-0.27: second book "3D Aqua Pool", sub title "Pinch and Slide" (aqua-pool/). Full screen. Pool picture from the owner's attached art with the swimmers lifted out; all 16 swimmers are our own 3D three.js models (js/swimmers.js). Touch water: all come; lift: they swim off; touch a swimmer and slide: it and any passed over follow; pinch: resize.
- V-0.28 (replaces the V-0.27 touch rules): frogs, snails and starfish are 3D movers too (23 friends), lifted out of the pool picture. Drag moves only the touched friend; the rest move on their own. Touch on plain water: all dash to the shore, wait a moment, then go back to their own movement. Pinch resizes.
- V-0.29: taps on plain water take turns: to the shore, then gather at the finger (they follow while it is held), and so on. After a few seconds they move on their own again. Drag one and pinch are unchanged.

## Common book settings (standing rule: every book)
- Top bar tabs: Home, Upload Image (saved pictures are shared by all books), Live version, Update, How to Play, Full screen, SaNa tips, Demo, New, Speed, Sound (Music and the game's own sounds), then the game's own tabs.
- The scrolling tips bar is the third row. Every tab coloured; one font size and bold weight; rows filled; the play area sits below the bar.
- V-0.30: 3D Aqua Pool has the common book settings.

## Moving between books (standing rule)
- Every book game has Back (bottom left) and Front (bottom right), made by nav.js from the order in books.js. Back from the first book: welcome page. Front from the last book: the "Coming soon" page.
- The welcome page covers are only to look at (not tappable). "Tap to play" (after the grown-up sum, if locked) opens the book page (#books): every book and "Coming soon"; the tapped book opens its game.
- The Home button on every book game opens that book page.
- V-0.31: Back, Front and Home as above.
- V-0.32: Aqua Pool finer 3D samples (arowana, flowerhorn, duck).
- V-0.33: every Aqua Pool friend remade in detailed 3D (aqua-pool/js/swimmers.js); friends nudge apart so they do not pile up.

## Pictures before download (standing rule)
- Every swimmer and character must look 3D and lifelike, like the base picture of its book.
- Before giving a download zip with new or changed models: take screenshots of what three.js draws, set them beside the base picture, fix what does not match, and show the owner that sheet with the zip.

## Aqua Pool turning (V-0.34)
- A dragged (held) friend turns over at an even rate set by the Speed tab: rolls (back, tummy), then spins (front, side, tail). Let go and it rights itself. Every new friend needs a painted tummy/underside.

## Aqua Pool pond speeds (V-0.35)
- Speed tab: Slow 1/4, Medium 1/2, Normal 1, Fast 2 (each step double). It applies to everything that moves, held friends too.
- V-0.35 introduced guard rings. V-0.90 replaced the ring controls with direct hold and drag.

- V-0.36: standalone UI review copy. Shared welcome, cover sizing, SaNa tips, Fit playroom, Play Tools and Play Lock. The 3D games use the original Three.js library and gameplay code.

- V-0.37: SaNaToddler-matched welcome and shelf for SaNa 3D. Shared sound, music and touch feedback connect the shelf to both original Three.js games.

- V-0.38: local test with the owner-supplied family photo and SaNaToddler-style Common Game Controls, play header and footer. The 3D books keep their original models and gameplay. Confirm parent permission before publishing the family photo.
- V-0.39 standalone test: Aqua Pool uses the same pond artwork in the browser preview and when opened directly from the extracted folder. Keep Upload Image, Speed and Ring readable and fill the toolbar rows in both books.
- V-0.40: Aqua Pool Ring All gives all 23 swimmers moving guard rings. Fit their models by a common scale, preserve clearance between rings, and keep the snake in a calm folded Z pose. Touch a ringed swimmer to pause and turn it. A second tap on its body releases it.
- V-0.41: Normal view shows all controls. Fit playroom keeps game tools with Normal view and Play Lock. Locked play hides the toolbars and requests device fullscreen where available. Hold Unlock for three seconds to return to the previous view. The owner confirmed parent permission for the existing family welcome photo in this public app.
- V-0.42: Armored Dino is the first Super Robots character in the Age 3 roster. Add future Age 3 character buttons with data-robot-age="3" and register their rig in FRIENDS. The Theme tab keeps the existing background options. Suppress browser context menus and secondary mouse actions throughout the app while keeping its own Print / Save controls.

- V-0.43: Super Robots Age 3 replaces Armored Dino with the owner-supplied textured Dino Bot and articulated joints. Age 3 uses the shared meadow, play tools and common controls.

- V-0.44: Super Robots Age 3 opens as Dino Robots with 14 distinct friends, including the owner-supplied horned Dino Bot. Keep its palms and fingers attached to the wrists. Use a deeper, grounded knee bend for long legs and a slight bend for short legs. Remove Dance from Age 3 and keep the original controls in ages 2, 4 and 5. The welcome and shelf cover still say Super Robots.

- V-0.45: Age 4 has 14 Space Rovers. Move rolls the wheels and cycles one rover, all rovers and stop. Slide the cameras, antennas, sensors and collectors to pose them. The Age 4 Theme menu adds Mars Surface.

- V-0.46: contrasting wheel spokes and sidewall marks show each turn on Space Rovers. Move starts rolling immediately, and sliding the rover across the play area turns its wheels too.

- V-0.47: the Age 4 rover movement control is called Search. It keeps all eight rover movements and the Stop control.

- V-0.48: the group button says All Robots in Age 2, All Dino-Bots in Age 3, and All Rowers in Age 4.
- V-0.49: Age 5 Bird-Bots has 14 articulated birds. Tap the sky to fly or the grass to perch, use Fly for one bird or the flock, and Land to bring them down. Pose each bird by sliding its wings, wing tips, head, beak, legs, articulated knees or tail. Long-legged birds crouch more deeply.
- V-0.50: Age 5 Bird-Bots alternate their wings up and down as they walk on the ground, with a delayed swing at the wing tips.
- V-0.51: Age 5 Bird-Bots show the same yellow destination ring as the other rooms when a child taps the grass or uses Land. The ring disappears on arrival or when the move is stopped.
- V-0.52: the Age 5 Bird-Bots yellow destination ring has a thinner outline and the same outer diameter.
- V-0.53: all four bot age groups use the same thin yellow ring for manually chosen ground destinations, including landings.
- V-0.54: Age 5 Bird-Bots show the thin yellow ring for tapped sky and grass destinations. The sky ring faces the player. Tapping a destination during Fly gives the player control.
- V-0.55 preview: 3D Aqua Pool Age 3 opens a rectangular planted Guppy Aquarium with ten small animated fish. Age 2 keeps the original pond, its 23 swimmers and its background settings.
- V-0.56 preview: Age 3 uses the approved wide acrylic aquarium artwork at its native proportions. Sixteen fish have distinct bodies and fins, and children can gather them with a tap or feed them through three slots. Age 2 keeps its pond and 23 swimmers.
- V-0.57 preview: All three food containers sit immediately above their feeding slots on the aquarium lid, with room for the planter.
- V-0.58 preview: The lid and feeding slots stay aligned on small screens when the top controls take more room.
- V-0.59 preview: Age 3 uses one realistic acrylic tank image with three molded clear feeding stations. Carry a pinch of fine grains into an opening and watch them sink as the fish open their mouths to eat.
- V-0.60: Publish the approved Age 3 Freshwater Aquarium with 16 fish, three full glass grain jars, and a lid with the light strip removed. Age 2 keeps the original pond and 23 swimmers.
- V-0.61: Age 3 Aquarium adds 18 fish with distinct bodies and fins. Red, green, and golden pellets stay visible when picked up. Each serving draws the free-swimming school to the chosen slot. Age 2 keeps its pond and controls.
- V-0.64: The green field fills the space around the Age 3 tank. Interrupted updates offer a retry and keep the playable saved version available. The game also opens in browsers with offline setup disabled.
- V-0.65: Age 3 Aquarium fills the play area with its own tank and uses the full width for swimming. Aqua Pool Ages 4 and 5 are blank. Back and Front visit each age in each book, and opening a cover starts at Age 2.
- V-0.66: Free Age 3 fish follow a moving touch in a spaced school. Quick drops through different slots split the school so each group can eat at its slot.
- V-0.67: Gathering fish leave a visible gap, including between their fins and tails, while following a touch or waiting around a tap.
- V-0.68: Hold and drag an individual Age 3 fish, like in the Age 2 pond. Touch open water to gather the fish with space between them.
- V-0.69: Age 3 fish look for clear water to pass and give way. They turn before swimming back, and their tails and side fins keep moving even when they slow down.
- V-0.70: Age 3 fish steer around each other without jumping to new places. Their turns keep the dorsal side up, and the Speed control shows three distinct levels.
- V-0.71: Age 3 fish have rounded bellies and a slightly lower viewing angle. The guppy, fantail and tiger barb follow the approved color and shape reference.
- V-0.72: Holding an Age 3 fish in its ring shows a close-up of just that fish. Lifting restores the full aquarium and the fish swims in the middle of its ring again.
- V-0.73: The 16 Age 3 aquarium fish gather around every open-water tap. Their individual swimming spaces account for bodies and fins, and they pause together before swimming off.
- V-0.74: Fit the welcome page in a single viewport in both orientations. Every aquarium tap with Ring Off calls the school, even during feeding. Dropping pellets sends the swimmers to separate groups at the active slots, with room for the farther fish to pass and reach the food.
- V-0.75: 3D Aqua Pool Age 4 opens as Big Swimmers with 12 distinct 3D swimmers, two glass jars with animated shrimp and feeding worms, and one shared feeding slot. Each jar refills automatically after a drop. Swimmers close their jaws and swim away after swallowing. Age 4 uses the Age 2 splash, gather, drag and pinch gestures. Age 3 keeps its separate pellet aquarium and Age 5 stays blank.
- V-0.76: Big Swimmers has shrimp, worms and dried fish food in three self-refilling jars. Food can go into any of the left, middle and right slots. Separate groups approach the active slots. Tapping a swimmer briefly opens its jaws to show its teeth and then closes them again.
- V-0.77: The three Big Swimmers openings use the tank artwork alone, with named controls for screen readers. Each swimmer draws its food through its own 3D mouth, visibly gulps, then closes its jaws and swims away. Allow about two and a half seconds for each bite.
- V-0.78 preview: Age 4 uses individual ImageGen colour and relief textures on twelve Three.js swimmers. The Flowerhorn follows the Age 2 model's coral, blue pearling and rounded head. Swimmers have separate tooth rows, gums, palates, tongues and recessed throats, with distinct shapes and swimming styles.
- V-0.79 preview: Age 4 Big Swimmers use softer filmic lighting, moving water light, refreshed skin normals and curved translucent fins. The tank view shows a little more of each swimmer's back. Age 2 remains the visual reference.
- V-0.80 preview: The first open-water tap gathers the Age 4 swimmers. Tap elsewhere or slide across the water to move the school. The shrimp and worm jars show twelve lively creatures each and refill after a feeding.
- V-0.81 preview: Age 4 swimmers each reach an assigned spot around the tap, using another route when fish block the way. Big Swimmers uses the Age 2 Flowerhorn model with an animated feeding jaw.
- V-0.82 preview: All twelve Age 4 swimmers have distinct bright colours. The skin detail and translucent fins carry those colours, with the original Flowerhorn as the reference.
- V-0.83 preview: The Age 4 dried-fish jar is filled with flakes, and the three feeding openings and their touch targets are wider.
- V-0.84 preview: Jar labels on small screens sit above the wider feeding openings so the holes stay fully visible.
- V-0.85 preview: Clear blue tank water is visible through all three wide Age 4 feeding openings. The dried-fish jar is full, and the larger drop areas work with mouse and touch.
- V-0.86: Bright red rims mark the three wide Age 4 feeding openings while keeping the blue tank water visible inside.
- V-0.87 preview: Age 5 Coral Reef brings 39 swimmers from Ages 2, 3 and 4 into a full underwater reef. Tap the water to gather them, or hold and slide to guide one swimmer.
- V-0.88 preview: Reef taps call the free swimmers toward a yellow ring at the touch point. Holding a ringed swimmer fits that swimmer to the play area in all four Aqua Pool ages, and lifting restores the ring view.
- V-0.89 preview: Fit the reef school around the tapped water, with room between fish and short movement steps through rendering stalls.
- V-0.90: Age 5 adds the Coral Reef with 39 swimmers. In all Aqua Pool ages, hold any swimmer for a solo close-up, slide to move it, and lift to return to the full scene. Removed the ring controls.
