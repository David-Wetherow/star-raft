---
layout: default
title: The Good Life Wayfinder
---
<div class="home-intro">
  <h1>The Good Life Wayfinder</h1>
  <p class="lead">A good life, for any of us. Built one small step at a time, by a circle you choose.</p>
</div>

<div class="raft-wrap">
<nav class="raft sterns-in" aria-label="The planning steps, around the person at the center">
  <svg class="raft-water" viewBox="0 0 100 100" aria-hidden="true">
    <defs><filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter></defs>
    <g filter="url(#rough)">
    <circle class="thread" cx="50" cy="50" r="43.5"/>
    </g>
  </svg>
  <a class="hub" data-fly href="{{ '/journey/' | relative_url }}#q-name">
    <svg class="hub-art" viewBox="0 0 100 100" aria-hidden="true">
      <path class="tiny-star" d="M50 3.5l1.9 4.3 4.6.4-3.5 3 1.1 4.5-4.1-2.4-4 2.4 1-4.5-3.5-3 4.6-.5z"/>
      <g transform="translate(20 14) scale(2.5)" style="stroke-width:1.75"><path d="M14.9 5.4C16 3.5 14.6 1.4 12.3 1.4 10 1.4 8.7 3.2 9.2 5 9.7 6.6 11.6 7.2 13.1 6.4"/><path d="M3.8 8.2c1.5 3.3 4.6 4.7 8 4.5 3.2-.2 6-1.9 8-4.8"/><path d="M8.1 12.5c-.4 2.4-.5 4.9-.3 7.4.6.1 1 .1 1.3-.2l2.9-3 2.9 3c.3.3.8.3 1.3.2.2-2.6.1-5.2-.4-7.7"/></g>
    </svg>
    <span class="hub-title">The person at the center</span><span class="hub-sub">start here: gather your circle</span></a>
  <a class="boat" style="--i:0" data-fly href="{{ '/journey/' | relative_url }}#q-dream">{% include mark.html name="sun" %}<span class="boat-no">1</span><span class="boat-title">The dream</span><span class="boat-sub">capture the vision</span></a>
  <a class="boat" style="--i:1" data-fly href="{{ '/journey/' | relative_url }}#q-when">{% include mark.html name="path" %}<span class="boat-no">2</span><span class="boat-title">A waypoint</span><span class="boat-sub">a positive, possible future</span></a>
  <a class="boat" style="--i:2" data-fly href="{{ '/journey/' | relative_url }}#q-now">{% include mark.html name="stone" %}<span class="boat-no">3</span><span class="boat-title">Where we are now</span><span class="boat-sub">capture the now</span></a>
  <a class="boat" style="--i:3" data-fly href="{{ '/journey/' | relative_url }}#q-who">{% include mark.html name="people" %}<span class="boat-no">4</span><span class="boat-title">Who's with us</span><span class="boat-sub">the circle</span></a>
  <a class="boat" style="--i:4" data-fly href="{{ '/journey/' | relative_url }}#q-mirror">{% include mark.html name="enroll" %}<span class="boat-no">5</span><span class="boat-title">Who to enroll</span><span class="boat-sub">where the gift is mirrored</span></a>
  <a class="boat" style="--i:5" data-fly href="{{ '/journey/' | relative_url }}#q-stronger">{% include mark.html name="knot" %}<span class="boat-no">6</span><span class="boat-title">Getting stronger</span><span class="boat-sub">staying on track</span></a>
  <a class="boat" style="--i:6" data-fly href="{{ '/journey/' | relative_url }}#q-bold">{% include mark.html name="foot" %}<span class="boat-no">7</span><span class="boat-title">A bold step</span><span class="boat-sub">and the next 30 days</span></a>
  <a class="boat" style="--i:7" data-fly href="{{ '/journey/' | relative_url }}#q-mystep">{% include mark.html name="lantern" %}<span class="boat-no">8</span><span class="boat-title">Each person’s step</span><span class="boat-sub">and the next meeting</span></a>
</nav>
</div>
<div class="home-begin">
  <a class="btn primary begin-main" data-begin href="{{ '/journey/' | relative_url }}#q-name">Begin at the center <span aria-hidden="true">→</span></a>
  <a class="btn begin-alt" href="{{ '/journey/' | relative_url }}#q-arrive">We already have a circle</a>
  <p class="home-sub begin-sub">Plan with <a href="{{ '/about/' | relative_url }}">Good Life Circles</a>, David Wetherow’s method, one question at a time. Every answer builds your plan, and at the end you’ll have it on one page, drawn as a PATH.</p>
  <p class="begin-open"><label class="file-btn linkish">Open a saved plan<input type="file" data-whole="open" accept=".html,.htm,.json,text/html,application/json"></label></p>
  <p class="begin-kept" hidden></p>
  <p class="whole-note" aria-live="polite"></p>
</div>
<script>
  // Coming back to a plan already started in this browser: carry on from the next empty question.
  (function () { try {
    var p = JSON.parse(SRStore().getItem("star-raft-plan-v1")), n = p && p.fields && (p.fields["person.name"] || "").trim();
    if (!n) return;
    var a = document.querySelector("[data-begin]");
    a.href = a.href.replace(/#.*$/, "#next");
    a.innerHTML = "Carry on with " + n.replace(/[&<>"]/g, "") + "’s plan <span aria-hidden=\"true\">→</span>";
    // and say when a copy was last kept, so nobody is surprised
    document.addEventListener("DOMContentLoaded", function () {
      var W = window.StarRaftWhole, el = document.querySelector(".begin-kept"); if (!W || !el) return;
      var m = W.meta();
      if (W.unsaved(m)) { el.innerHTML = (m.kept ? "The last copy of this plan was kept " + W.ago(m.kept) + ", and it has changed since." : "No copy of this plan has been kept yet.") + ' <button type="button" class="linkish" data-whole="download">Download it now</button>'; el.hidden = false; }
    });
  } catch (e) {} })();
</script>
<div class="raft-more">
  <a class="tab-boat" data-fly href="{{ '/journey/' | relative_url }}#q-arrive"><span class="boat-no">↻</span><span>Each time we meet</span></a>
  <a class="tab-boat" data-fly href="{{ '/journey/' | relative_url }}#q-grown"><span class="boat-no">∞</span><span>Over the years</span></a>
</div>

<script>
  // The boats back in around the person, in step order: on the first visit in a session.
  (function () { var r = document.querySelector('.raft'), b = document.body;
    try { if (sessionStorage.getItem('sr-rafted')) return; sessionStorage.setItem('sr-rafted', '1'); } catch (e) {}
    r.classList.add('animate'); b.classList.add('raft-arriving');
    var last = r.querySelector('.boat:last-of-type');
    last.addEventListener('animationend', function done() { last.removeEventListener('animationend', done); r.classList.remove('animate'); b.classList.remove('raft-arriving'); });
  })();
</script>
<script src="{{ '/assets/raftfly.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
<p class="raft-caption">A circle gathers around one person - one new member at a time, by invitation and agreement. Everyone can see each other. There’s a safe place in the center when things get hard. Press any step to go straight there, or see <a href="{{ '/map/' | relative_url }}">the whole journey on one page</a>.</p>

<section class="learn" aria-labelledby="learn-head">
  <h2 id="learn-head">Learn the method</h2>
  <nav class="learn-row" aria-label="About the method">
  <a class="tab" href="{{ '/about/' | relative_url }}">{% include mark.html name="stone" %}<span>What it is</span></a>
  <a class="tab" href="{{ '/directions/' | relative_url }}">{% include mark.html name="path" %}<span>Directions</span></a>
  <a class="tab" href="{{ '/agreements/' | relative_url }}">{% include mark.html name="knot" %}<span>Agreements</span></a>
  <a class="tab" href="{{ '/roles/' | relative_url }}">{% include mark.html name="people" %}<span>Roles</span></a>
  <a class="tab" href="{{ '/card-deck/' | relative_url }}">{% include mark.html name="cards" %}<span>Card deck</span></a>
  <a class="tab" href="{{ '/training/' | relative_url }}">{% include mark.html name="book" %}<span>Training</span></a>
  <a class="tab" href="{{ '/teachers/' | relative_url }}">{% include mark.html name="tree" %}<span>Our teachers</span></a>
  <a class="tab" href="{{ '/stories/' | relative_url }}">{% include mark.html name="feather" %}<span>Stories</span></a>
  </nav>
</section>

<section class="doors" aria-labelledby="doors-head">
  <h2 id="doors-head">Where are you in the journey?</h2>
  <p class="doors-lead">Pick the one that fits today. The coach will meet you there, with a few good questions to start from.</p>
  <div class="stones">
  {%- for d in site.data.coach.doors %}
    <a class="pebble-item" href="{{ d.href | relative_url }}#coach-{{ d.key }}">
      <span class="pebble">{% include mark.html name=d.mark %}<span class="pebble-title">{{ d.label }}</span></span>
      <span class="pebble-note">{{ d.sub }}</span>
    </a>
  {%- endfor %}
  </div>
</section>
<section class="tracks" aria-labelledby="tracks-head">
  <h2 id="tracks-head">Other ways in</h2>
  <p class="tracks-lead">The same method, for the other people who carry it. Each will work like the circle's plan: one question at a time, ending in a plan of its own. David is still building these.</p>
  <div class="tracks-list">
  {%- for t in site.data.tracks %}{% unless t.live %}
    <a class="track" href="{{ t.url | relative_url }}">{% include mark.html name=t.mark %}<span class="track-t">{{ t.title }}</span><span class="track-s">{{ t.sub }}</span><span class="track-soon">coming later</span></a>
  {%- endunless %}{% endfor %}
  </div>
</section>

## Who will be there?

Families come to this work carrying two questions. *Who will be there for my son or daughter when we’re gone?* And *how do we build a good life - now - while we’re still here to help?* A Good Life Circle is my best answer to both. Read [what a circle does, and what it offers]({{ '/about/' | relative_url }}#question), or see [where a circle can take you]({{ '/directions/' | relative_url }}).

## What a Good Life Circle is

Good Life Circles is a method for gathering an enduring circle of support, connection and creative action around one person - or one person and their family - one small step at a time.

It grows out of a lifetime of learning from people who built circles of support, from person-centered planning (PATH in particular), and from the families and friends who have shown us, over and over, what a good life looks like when it’s rich in relationships. I’ve tried to gather that learning into a **pattern language**: small, friendly pieces of practice wisdom that you can pick up and use right where you are.

For many years I called it the Star Raft, after a ring of boats I was invited into on Lake of the Woods. The raft is still at the heart of it - [here’s that story]({{ '/metaphor/' | relative_url }}). The star is the dream we steer by. The circle is the raft. And the goal is the one any of us would want: a good life.

I don’t see a circle like this as ‘temporary’ - most of us will need allies to be ‘on purpose’ for a lifetime. But it is designed to operate - and in fact to find its greatest strength - at times when the ‘system’ is at its most turbulent, maladaptive, and maddening.

## A journey, taken together {#journey}

I think of this work as a journey that a circle takes together. The images help us find our way, but each one stands for something plain and practical that we actually *do*:

| On the journey | What we actually do |
|---|---|
| **The North Star** | Listen, as closely as we possibly can, to the hopes and dreams of the person at the center. That dream sets the direction for everyone. |
| **Travelling companions** | Gather a circle chosen by the person at the center, one invitation at a time, starting with people we already know and trust. |
| **Getting our bearings** | Take an honest, kind look at where we are now: what’s helping, what’s hard, and what resources are already here. |
| **A waypoint** | Picture a positive, possible future - about a year out - and describe it as if it has already happened. Then ask how it happened, and who helped. |
| **Taking turns at the work** | Share the roles, so nobody has to carry everything, and everyone learns how. |
| **Checking the route** | Meet at least once a month. Celebrate what’s done, notice what’s changed, and adjust. |
| **The next step** | Before anyone leaves, each person says out loud the one small step they’ll take, and we set the date for the next meeting. |

## Four movements

The card deck - and the work itself - moves in four directions, around and around:

1. **Gather your circle.** Build a conscious, on-purpose circle, one invitation at a time. Start with people whom you already know and trust, and who know and trust you.
2. **Set a good direction.** It starts (and continues) with a person-centered plan, or simply a good conversation - listening as closely as we possibly can to the hopes and dreams of the person at the center.
3. **Share the roles.** Take turns sharing the roles, so the work is carried by many hands and nobody has to be the hero.
4. **Keep the circle going.** Keep up momentum, get through the slow stretches, and work to ensure continuity as people come and go.
