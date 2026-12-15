# Star Raft site: development to-do list

A working list of what's planned. Tick items off as they're done.

## Now (browser-only, no logins)

- [x] Sticky top bar
- [x] Progress circles on hulls (saved in the browser)
- [x] Workbook block: notes + checklist on a page, printed with a checklist page
- [x] Section pages: Safety planning, Your training plan
- [x] PATH planner (browser-only; print, email, save/open file)
- [ ] Turn each remaining hull into its own section page with related hulls and a workbook
- [x] Presentation view: on a wide landscape screen (iPad on its side, presentation board) each page becomes screen-sized panels, no scrolling; swipe, arrow keys, clicker or the bar at the bottom; "next" carries on to the next page (assets/present.js, the "Present" button)
- [ ] Sub-steps: mark panel breaks in a page with `data-panel` so each panel is one sub-step, with its own read-aloud text and its own place to write
- [ ] "Full page" button for pages that need more room (planner, worksheets)
- [ ] Print the whole plan: planner + every workbook in one PDF
- [ ] Printable worksheets, agendas and checklists in the manual
- [ ] Describe the Gift-Holder role (David)

## Content from David

- [ ] A story for each page (Stories page has a slot for each)
- [ ] "What David learned" for each teacher
- [ ] Decide whether Jean Vanier stays on the teachers list
- [ ] More connections: books, websites, writings
- [ ] Photos: Madrona Point, driftwood, tide pools
- [ ] Get the 2026 Presentation Master PDF (73 MB, in Dante's Drive) into a readable form
- [ ] His own drawing of a person / a raft for the mark

## Later: logins and the team hub

Needs a hosted backend, a privacy policy, and security rules agreed with David before any real person's details are stored.

- [ ] Accounts and sign-in; each circle as a private team
- [ ] Shared team plan, roles that change as people come and go
- [ ] Meeting minutes and agendas stored with the plan
- [ ] Email notifications and reminders
- [ ] Orientation for new circle members from the team's own plan
- [ ] Sharing links for social media and messaging

## Voice and coaching (ideas, needs David's consent)

- [ ] "Listen to this page" button using the browser's built-in voice (free, no server)
- [ ] Gather clean recordings of David's voice (talks, videos) with his written OK
- [ ] David's voice clone (e.g. ElevenLabs Professional Voice Cloning; David verifies it himself) to pre-record page readings as audio files
- [ ] Rules for the clone: only his own words, labelled as an AI voice, David can withdraw it
- [x] Coach, phase 1: a coach panel on every page with prepared notes in David's voice (_data/coach.yml), read aloud on request, and the four "where are you?" doors on the home page. No server.
- [ ] Coach, phase 2: live conversation through a small server (Cloudflare Worker + Claude API), no logins. Needs David to own the API account and set a monthly cap. Plan: https://claude.ai/artifact/MVaLAvunYqnUxJJuDEBF8b
- [ ] Coach, phase 3: plan-aware coaching ("Show the coach my plan")
- [ ] AI coach (needs the server and logins): reads a circle's PATH plan and workbooks against the method (agreements, roles, PATH steps, card deck) and suggests what's missing, next steps and questions to ask; never decides for the circle
- [ ] Privacy rules for the coach agreed with David before any real plans go through it

## Card deck and training

- [ ] Animated presentations for each suit of the card deck
- [ ] Session guides and slides for the training series
- [ ] Team training sessions, team worksheets, team checklists

## Site

- [ ] Custom domain, if David chooses one

## The Good Life Wayfinder (one question per page)

- [x] /journey/: every question of the method in David's order, one per screen; rail of boats; flick to move, wrapping round at the ends; slide a thumb along the rail (_data/questions/circle.yml, _layouts/deck.html, assets/deck.js)
- [x] Coaching buttons on every question, written per question (`ways`, `stuck`, `coach:` in the data file)
- [x] "What needs work" finder, progress on each boat, Our plan sheet; whole plan prints in David's order
- [x] Placeholder tracks on the landing page: organizations, training, training the trainers, evaluation (_data/tracks.yml)
- [ ] David reads and corrects the wording of every question, why and coaching note
- [ ] A story from David for each question (`david:` in the data file)
- [ ] Questions for the other tracks, each with its own end-of-track report
- [ ] Read-aloud and the coach panel on the question pages
- [x] Old step pages (and the person page, /plan/, safety) now open their questions in the Wayfinder (front matter `wayfinder:`)
- [x] Finish line after step 8 (/journey/#q-finish): the plan so far drawn as a PATH, Download / Print, and "before anyone leaves the room" checks (`finish: true` on a group in the questions file)
- [x] The plan document opens with a one-page PATH (North Star, positive & possible, now to next steps, gifts, what matters), landscape when printed, a list on phones; blank parts print with room to write
- [x] The old /planner/ is retired: it opens the Wayfinder. Plans saved from it still open, and its circle table still prints
- [x] Front door: one "Begin" (or "Carry on with <name>'s plan", which goes to /journey/#next), "We already have a circle", and "Open a saved plan"; reading links moved below the raft
- [x] Resting places in a long session (`rest:` on a question): after getting to know the person, and after Now. Each offers "Stop here for today" (the finish line) or "Keep going". "Finish for today" in the top bar and in Go elsewhere
- [x] Harder to lose (still browser-only): a reminder after five new answers or half an hour without a copy; "Our plan" marked while changes are unkept; "Send it to myself" (share sheet on phones, download + email elsewhere); drop a saved plan file on any page to open it; the home page says when a copy was last kept; the browser is asked to keep the plan (navigator.storage.persist); "forget when I close this tab" warns before leaving with unkept changes
- [ ] Ask David whether the PATH sheet should read in his usual order, and whether to add his "Sweet places" column
