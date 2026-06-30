# The Humanizer - Writing That Does Not Read Like AI

A LinkedIn post that reads like a machine wrote it gets scrolled past, and worse, it tells the reader you outsourced your thinking. This playbook is the voice ruleset the `/linkedin-humanizer` skill enforces. It is written so a human can apply it by hand too.

The goal is not to hide that you use AI to do the heavy lifting. The goal is that your posts sound like you talking, because that is what earns trust and replies on a feed full of generated sludge.

## The core idea

People can now smell AI writing in about two seconds. The tells are not subtle. They are em-dashes, symmetric three-bullet lists, hedged qualifiers, and a tidy closing summary that no human bothers to write in a social post. When a reader spots those tells, they stop reading and they quietly downgrade you. The post still "looks professional." That is exactly the problem. Professional-looking and trusted are different things, and on LinkedIn the second one is what converts.

So the Humanizer does two jobs. It strips the AI fingerprints out, and it rebuilds the draft in a real human cadence: a bit messy, opinionated, specific, and easy to read fast.

## The DO list

Apply these to make writing sound like a person who actually knows the topic.

| Do | Why it works |
|---|---|
| Run-on sentences with comma splices | Real speech does not stop at grammatically perfect boundaries. A comma splice ("I tried it for a week, it changed how I write") reads like a person mid-thought, not a press release. |
| Casual contractions everywhere | "I'm", "you're", "won't", "didn't". Formal AI writing avoids contractions and ends up stiff. Contractions are the fastest way to sound human. |
| CAPS for emphasis, sparingly | One or two ALL-CAPS words in a post ("this is the part NObody tells you") read as natural emphasis. Bold-everything reads as a deck. Use it for the single most important beat. |
| Specific, concrete verbs | "I rewrote it", "I deleted the intro", "I cut 40 words". Concrete verbs carry proof. Vague verbs ("optimize", "improve", "enhance") carry nothing and signal a template. |
| "I" not "we" in hooks | "I" is one human with a point of view. "We" is a brand, and brands get scrolled past. Solo operators win on the feed precisely because they are a person, so open as one. |
| Statements, not questions, at the end | A confident statement ("this is why most cold DMs die in the first line") lands harder than a soft question ("what do you think?"). Questions at the end read as an AI fishing for engagement. |
| Low reading level | Aim for around a grade 5 to 7 reading level. Short words, short sentences mixed with the odd long one. Easy to read fast on a phone. Complexity reads as hiding. |
| One direct, un-hedged opinion | Take a side. "Most lead magnets are landfill." No "it depends", no "in many cases." A clear opinion is the whole reason someone stops scrolling. |

## The DON'T list - the AI fingerprints

Each of these is a tell. Each one, on its own, makes a reader suspect a machine wrote the post. Strip them all.

| Don't | Why it signals AI |
|---|---|
| Em-dashes | The single loudest tell. Models reach for the em-dash constantly; humans typing a quick post almost never do. Use a comma, a period, or a space hyphen space instead. |
| The banned vocabulary cluster | leverage, delve, landscape, navigate, utilize, foster, robust, supercharge, seamless, unlock, elevate, game-changer. These words cluster in generated text far more than in human writing. One is a yellow flag, three is a confession. |
| McKinsey three-bullet symmetric lists | Three bullets, each the same length, each starting the same way. Real thinking is lumpy. Symmetric lists read as a model padding to a structure. Break the symmetry or kill the list. |
| Over-formal openings | "In an increasingly competitive market..." or "As businesses look to grow...". Nobody talks like this. It is the throat-clearing a model does before it says anything real. Cut straight to the point. |
| Closing summaries | "In conclusion...", "To sum up...", "The key takeaway is...". A human writing a 6-line post does not summarize 6 lines. The summary is the model wrapping a bow no reader asked for. |
| Consultant-speak qualifiers | "It's worth noting that", "arguably", "in many respects", "to a certain extent". Hedging dilutes the opinion that was the only reason to read. It signals a model covering itself rather than a person who believes something. |
| Fake-candid openers | "Let me be honest with you", "Here's the truth nobody tells you", "I'll be real for a second". These are templated fake intimacy. A genuinely candid line just says the candid thing. The announcement of candor is the tell. |
| Scattered AI emojis | The rocket, the sparkles, the check-mark bullet salad. Emoji used as decorative bullet points across a post is a generated-content signature. At most one emoji, placed where a human would actually put one, or none. |

## Voice constraint as content

Here is the move that turns the ruleset into an advantage instead of a checklist.

Name the slop the reader hates, inside the post. When you write "no em-dashes, no 'would love to hop on a call', no 47-slide deck", you do two things at once. You prove you are a human who has the same allergy the reader has, and you make the copy land harder by contrast. The reader nods because you just said the thing they were thinking.

This works because the reader is already exhausted by generated outreach and generated posts. Calling it out by name is a pattern interrupt. It says "I am not that." A few ways it shows up:

- In a hook: "I deleted every em-dash from my last 30 posts. Replies went up. Here is why."
- In an offer line: "No 'quick call to pick your brain', no template DM, no 12-step funnel. Just the draft, ready to send."
- In a teardown: "This cold message has three tells that scream AI wrote it. Most people send all three."

The constraint becomes the content. The thing you refuse to do is itself a point of view, and a point of view is what the feed rewards.

## How to apply it by hand

If you are editing a draft without the skill, run this pass in order:

1. Search the draft for em-dashes. Delete every one. Replace with a comma, a period, or a space hyphen space.
2. Search for the banned vocabulary cluster. Swap each word for a plain one.
3. Find any three-bullet symmetric list. Break the symmetry, or rewrite it as two uneven sentences.
4. Cut the opening if it is throat-clearing. Start on the most interesting line in the post.
5. Cut the closing summary entirely. End on the strongest statement, not a recap.
6. Delete every hedge and qualifier. If a sentence has "arguably" or "it's worth noting", the sentence is weaker for it.
7. Add contractions everywhere they fit.
8. Make sure exactly one opinion in the post is stated flat, with no escape hatch.
9. Read it out loud. If you would not say it to someone across a table, rewrite that line.

That last step is the real test. AI writing fails the read-aloud test. Human writing passes it.

## How the skills use this

This playbook is the ruleset behind the voice work across the engine.

- `/linkedin-humanizer` enforces every rule above on any draft you pass it. It strips the fingerprints, applies the DO list, and shows you the before and after so you can see what changed. It drafts only; you approve the final wording before anything is posted or sent.
- `/linkedin-post-writer` writes new posts to these rules from the start, so the humanizer pass is a final check rather than a rescue.
- `/linkedin-reply-triager` and any outreach drafting skill route their drafts through the same voice rules, because a DM that reads like AISounds worse than a post that does. Same fingerprints, same fixes.

The brief loads automatically into every session, so the skills already know your voice profile, your ICP, and your offer before they apply these rules. You never have to re-explain who you are. You just have to approve, or rewrite the one line that does not sound like you yet.
