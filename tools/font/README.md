# David Print

`assets/fonts/david-print.woff2` is traced from David's own hand-printed charts in the
Star Raft 2026 slideshow (mostly slide 278 "When gathering the circle", plus slide 291
for F, K, T). J, Q, Z, ? and ! were drawn to match because no clean samples exist yet.
Capitals only; lowercase maps to capitals. Used for titles only.

Rebuild: render the slides at 300 dpi to /tmp/slides (pdftoppm -r 300), then
`python3 tools/font/build.py` (needs opencv, potracer, fonttools, brotli).
A sheet of A-Z and 0-9 written by David with one marker would make a proper version.
