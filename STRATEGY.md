# Strategy — "First Shift, Totally Not Melting"

## The brief
One original square picture, 1024x1024: a snowman on his first day at a beach
job, an ice-cream seller in full summer sun bravely pretending he is not
melting. Family-friendly, no text, no logos, no known characters. The judge
(a children's-book art director persona) weighs, in order: on-subject, joke
landing at a glance, charm of face and pose, craft.

## The concept (Boss's rule: a frozen MOMENT, not a still life)
The moment: the snowman has JUST lifted his triple-scoop cone for a customer
and the top scoop is already sliding off it, tilting mid-air, cherry and all.
At the same instant: a drip hangs off his drooping carrot nose, one coal eye
has slid down his face leaving a melt streak, his bottom ball has slumped
into a glossy puddle spreading at his feet — and he is beaming, giving a big
proud thumbs-up with his twig arm. The joke lands in one glance: proud hero
+ visibly melting, 0% worried.

## What the leaderboard taught (concept, not copy)
Blind rounds hide live ranks, but the early entry titles converge on the same
concept: "First Shift, Still Cool", "Proud Thumbs-Up While Melting Into a
Puddle", "First Day, Still Smiling". The winning concept is a cheerful,
proud snowman whose melting is the punchline — not a sad or scary melt. Our
entry takes that concept and stages it as one clear action (the sliding
scoop) with a charming face, in our own composition.

## Composition
- Hero close-up, 3/4 view. Snowman fills the frame; head is the centre, cone
  is the top-right focal point, thumbs-up the left.
- Motion cues: sliding pink scoop (tilted, off-centre), a pink blob already
  fallen mid-air, drips off the nose, hat brim and scoop, melt stream down
  the middle ball, slumped bottom ball.
- Freshness/gloss cues: glossy puddle with light streaks, scoop gloss,
  sparkles on scoops and puddle, sea sparkle.
- Light: bright beach daylight (the brief says full summer sun) with a big
  golden sun upper right; warm rim on the snowman's sunlit side; turquoise
  sea band and sand anchor the beach job.
- Materials: snow with cool blue shade, glossy scoops (pink/mint/cream),
  straw hat, red-and-white striped apron and cart awning (the "seller" read),
  waffle cone.
- Palette: snow white + sky blue + turquoise sea + sand gold + scoop pink /
  mint / cream + apron red. No text, no logos.

## Candidates
- v1: scoop slid too far (floated detached), thumbs-up fist read as a knot,
  cart cone read as a lollipop.
- v2 (chosen): scoop overlaps the mint scoop and reads as sliding off;
  thumbs-up fist + thumb clear; cart simplified to awning + tubs.
  Deterministic re-run sha256
  b9a5b586563f66246fc55c1629bc5164f07a85039925d7a027bc9d63781e912c;
  PNG 1024x1024, 129,614 bytes.

## Build
`main.ts` is a procedural rasteriser (scanline polygon fill, bezier blobs,
seeded RNG, 2x supersampling, hand-encoded PNG). No dependencies, no network.
