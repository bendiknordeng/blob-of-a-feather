import { ZONES, TOPP, SNARVEIER } from './level.js';
// The narrator. Dry, but on your side.
const FALL = {
  liten: ['Down, but not far.', 'A small correction.', 'You have been here before. It is almost cosy.', 'At least you landed softly.', 'Nobody saw that. Except me.', 'It was certainly a movement.', 'Gravity thanks you for showing up.'],
  middels: ['There went a few minutes. They were good ones.', 'Height is something you borrow.', 'It is not the fall that hurts when you are jelly. It is the view.', 'Everything you learned on the way up, you still have.', 'Jelly forgets its shape at once. Do the same.', 'You let go a little early. Or late. It was not right, anyway.', 'One more hop in the air would have saved you. Next time.', 'Breathe. You have no lungs, but the principle stands.', 'It goes faster the second time. That is statistics, not comfort.'],
  stor: ['I will be quiet for a while.', 'That was far.', 'You can close the tab. I will not tell anyone. Your height is saved, however low it is.', 'A feather falls slowly. You are a blob.', 'You have done all of this once. So you know it can be done.', 'Your hands know the way now. Let them.', 'I have nothing wise to say about this. It was just sad.', 'Some would call it wasted. But you did get better.'],
};
const ZONE = {
  verk: ['The Workshop. Someone has shed feathers between the screws. They were in a hurry.', 'Magnets do not care what you are. Only about what is on the button.'],
  klokke: ['The Clockwork. The flock left three days ago. Or three hours. The clock cannot agree with itself.', 'Every hop flips the day. Sun becomes moon, and moon becomes sun.'],
  tak: ['Outside again. From here you can see where they flew. South. It is always south.', 'The chimneys are connected. Whatever speed you fall in with, you fly out with.'],
  ledning: ['This is where they waited for the smallest one. For a long time, by bird standards.', 'Press ↑ in the air and you blow yourself up into a parachute. Warm air lifts it.'],
  himmel: ['I can hear someone up there. One. Not a flock.', 'Gravity has almost given up on you. Use that.'],
  torden: ['You thought this was the top. So did the people who built it.', 'Lightning strikes copper. It is very punctual about it.'],
  trekk: ['The Flyway. Everyone up here is going somewhere. You are going up.', 'A goose can carry half of you. All of you is a different conversation.'],
  boble: ['Someone makes bubbles up here. Someone else grows cacti. They do not speak.', 'Bubbles float up by themselves. All you have to do is avoid everything.'],
  nordlys: ['The Northern Lights. Down is a matter of opinion here, and there is a button for it.', 'What lies on the button decides which way is up.'],
  stjerner: ['Stars, on strings. They are hot, so do not sit on them for long.', 'Touch every star in a picture, and the picture becomes a thing. For a while.'],
  bane: ['There is no sound in space. I have turned it down, out of respect.', 'Every little world thinks it is the floor.'],
};
const TIPS = [
  [70, 'varm', 'Walls only hold you for a while. You are jelly, not glue.'],
  [100, 'rosa', 'Pink gives back what you bring. Fall far, and you go further.'],
];
const MILE = [
  [2.7, 'A fridge. Someone threw it away. Now it is a milestone.'],
  [8.6, 'A container. Something important used to live here. Now you do.'],
  [14.9, 'The view from here is mostly scrap. But it is scrap seen from above.'],
  [21, 'No floor under you now. Only good advice.'],
  [56.5, 'A pendulum is just something falling back and forth with dignity.'],
  [77, 'That gutter goes all the way down. Just so you know.'],
  [97, 'You are higher than anyone who ever wiped you up.'],
  [112.8, 'Clouds are not supposed to hold anyone. Do not mention it.'],
  [137, 'You are now inside the weather.'],
  [155, 'The yard is somewhere under that cloud. The mattress, too. It misses you.'],
  [178.5, 'The sky is turning dark. Not because it is late. Because there is less of it.'],
  [199.5, 'Space starts here, at two hundred metres. Nobody had climbed up to check.'],
  [221.4, 'You can see the curve of the earth. It is mostly downhill.'],
  [240.5, 'From here you can cover everything you have ever fallen from with one cheek.'],
];
// Hint på forespørsel (H), eller når du har stått fast lenge
const HINT = {
  skrap: ['The button on the car opens the hatch in the ceiling. But only while something is on it.', 'Half of you has no sling and no air hop. But it does have fifteen metres down to a mattress.'],
  verk: ['The first magnet runs while the button is held. The second one while it is not.', 'You can call your other half home while you are hanging on. That swaps the magnets.'],
  klokke: ['The plates swap every time you hop. Also when you hop in the air.', 'There are two layers at the top. Get through the first, hop, and the second is gone.'],
  tak: ['Fall from the highest thing you can find, into the lowest.', 'Someone has to hold the button that tilts the upper chimney.'],
  ledning: ['The gaps in the net are exactly as wide as half of you.', 'The transformer is hot, and hot air rises. ↑ in the air turns you into a parachute.'],
  himmel: ['It is the clock again, only with clouds.', 'The kite moves. The clouds do not.'],
  torden: ['Stand on the copper plate and wait. The sparks tell you when.', 'The second plate has no current. The yellow switch closes the circuit, if something stays on it.', 'Call the rest of you home in the air. Then you have a hop left.'],
  trekk: ['Whole blobs make geese sink. Hop on before they do.', 'From the pink cloud: leave half of you behind, and the middle goose lifts the rest.', 'Press E at the top of the ride, and you are whole enough to jump far.'],
  boble: ['Hold ↓ in a bubble and it almost stops rising.', 'The gap in the glass is too narrow for a big bubble. Half of you makes a small one.'],
  nordlys: ['Leave half of you on the green button. Then let go of the floor.', 'The pink button in the ceiling turns the room the right way up. The blue one on the floor opens the hatch for three seconds.', 'Blue button, then E, then up.'],
  stjerner: ['Three stars make the ladle. Then sit in it.', 'The key opens a hatch in the vault. It stays open for as long as the stars burn.'],
  bane: ['On a small planet you can run all the way round. Jump from the side that faces where you are going.', 'The big one is asleep. The button on the red one wakes it.'],
};
// Hvor fjærene er. Samme rekkefølge som feather() i level.js
const FJAER = ['One is behind the fridge. The tyre below it bounces.', 'One floats above the car, close to the wall.', 'One hangs to the left of the first magnet.', 'One is on the right, above the lathe.', 'One is by the small gear on the left.', 'One is just above the cuckoo clock.', 'One is high above the chimney on the right.', 'One is above the sloping roof, far left.', 'One is far left, above the upper crossbeam.', 'One hangs right below the fan.', 'One rides the warm air on the right.', 'One is between the two cloud layers, to the left.', 'One is above the grey cloud on the far right.', 'One is high up on the far left, by a small cloud.', 'One is far left, below the pink cloud.', 'One is on the right, higher than the island.', 'One is far left, on the way up from the letterbox.', 'One is on the right, above the glass.', 'One is on the right, below the stone ceiling.', 'One is to the left, in the room that is upside down.', 'One is to the right, above the pink cloud.', 'One is far left, just under the vault.', 'One is far left, beside the first planet.', 'One is on the far right, past the big planet.'];
const IDLE = ['No need to hurry. Rust spends years on the same thing.', 'Are you thinking, or did you leave?', 'It is fine to just hang for a bit.', 'Birds practise too. They just do it early in the morning.'];
const DUN = ['One more. Odd. You thought you had the only one.', 'Two. Someone up there is colder than they need to be.', 'This one is still warm.', 'They are too small to come from a big bird.', 'Someone had a hard time staying up here.', 'Six. You do not lose six feathers without noticing.', 'You are counting yours. Somewhere, someone is counting theirs.', 'They lie in a line going up. Or down, if you were the one falling.', 'The smallest in the nest gets the thinnest feathers.', 'Ten. The flock does not wait for someone who is missing ten.', 'Eleven. You are starting to look like a pillow.', 'Twelve. Half a bird. You know how that feels.', 'Someone was in a storm, and did not get out of it whole.', 'The geese say it passed here, walking.', 'Fifteen. That is more than most birds bother to look for.', 'Sixteen. It could fly on these, if it had to.', 'This one had a letter stuck to it. No stamp.', 'It is colder up here. Bring them all.', 'Nineteen. You are rustling.', 'Twenty. I have stopped making jokes about it. This is impressive.', 'It lost these last. It must have been so tired.', 'Two more.', 'One left. Two, if you count the one on your head.', 'All of them. You are carrying a whole bird now.'];
const HEMMELIG = {
  vask: 'Spin cycle. You are cleaner, and fifteen metres higher.',
  vent: 'The ventilation. It has been waiting for something soft.',
  gjok: 'Cuckoo. The clock had a vacant seat.',
  pipe: 'The chimneys are connected. Only Santa is supposed to know.',
  strom: 'You touched it. Now you are electricity. It suits you.',
  post: 'Air mail. You were not even folded.',
  hull: 'A black hole. A small one. It had room for one more.',
  fugl: 'The bird was asleep. Now it is flying. Do not say what you are.',
};
const SMAA = ['Too small for that. Half of you is still down there.', 'You need all of you to do that. Press E.', 'It was a good try. For half a blob.'];


export class Narrator {
  constructor(el, sound) { this.el = el; this.snd = sound; this.q = []; this.t = 0; this.seen = new Set(); this.cool = 0; this.idle = 0; this.used = {}; this.on = true; this.txt = ''; }
  once(id, s, pri) { if (this.seen.has(id)) return false; this.seen.add(id); this.say(s, pri); return true; }
  pick(k, list) { const u = (this.used[k] = this.used[k] || []); if (u.length >= list.length) u.length = 0; let i; do i = Math.floor(Math.random() * list.length); while (u.includes(i)); u.push(i); return list[i]; }
  say(s, pri = 0) { if (!this.on || this.mute) return; if (pri > 1) { this.q.length = 0; this.t = 0; } if (this.q.length < 3) this.q.push(s); }
  // Står du fast, kommer det et hint. Ny høyde nullstiller klokka
  stuck(dt, g) {
    const y = g.sim.cy, Z = ZONES[g.zoneI].id; if (Z !== this.hz) { this.hz = Z; this.hi = y; this.fast = 0; } if (g.sim.still > 0.15 && y > this.hi + 1) { this.hi = y; this.fast = 0; }
    this.fast += dt; if (this.fast < 80 || this.q.length || this.t > 0) return; const i = HINT[Z].findIndex((_, k) => !this.seen.has('hint' + Z + k)); this.fast = 0; if (i >= 0) this.once('hint' + Z + i, HINT[Z][i]);
  }
  start() { this.once('start', `The nest is ${TOPP} metres up. Birds live in nests.`, 1); }
  smaa() { if (this.t <= 0 || !this.seen.has('smaa')) { this.seen.add('smaa'); this.say(this.pick('smaa', SMAA), 2); } }
  // H: gåtene i området, så fjærene du ikke har funnet, på rundgang
  hint(g) { const Z = ZONES[g.zoneI].id, list = [...HINT[Z], ...[0, 1].map((i) => g.zoneI * 2 + i).filter((i) => FJAER[i] && !g.sim.got.has(i)).map((i) => 'A feather: ' + FJAER[i][0].toLowerCase() + FJAER[i].slice(1))]; this.hn = this.hs === Z ? (this.hn + 1) % list.length : 0; this.hs = Z; this.say(list[this.hn], 2); }
  fell(h) {
    this.idle = 0; const ny = h > 7 && !this.seen.has('reddet') && !this.seen.has('redd');
    if (h > 17) { this.say(this.pick('stor', FALL.stor), 2); this.snd.hush = 9; this.cool = 9; }
    else if (h > 7) { this.say(this.pick('middels', FALL.middels), 2); this.snd.hush = 4; this.cool = 14; }
    else if (h > 4.5 && this.cool <= 0) { this.say(this.pick('liten', FALL.liten)); this.cool = 40; }
    if (ny) this.once('redd', 'Next time, press space exactly as you hit the ground. Just once. You get most of it back.');
  }
  zone(id) { const z = ZONE[id]; if (z && this.once('z' + id, z[0], 1)) this.say(z[1]); }
  pipe() { this.once('ror', 'Oh no. Not the pipe.', 2) || this.say('The pipe again. You know the address.', 2); this.snd.hush = 10; }
  secret(id, n) { this.say(HEMMELIG[id], 2); if (n === SNARVEIER) this.say('That was all the shortcuts. You read buildings the way others read books.'); }
  dun(n) { this.say(DUN[n - 1], 1); }
  // Fortelles uansett om fortelleren er slått av: dette er historien
  tell(s, sec) { this.q.length = 0; this.txt = s; this.shown = 0; this.last = -1; this.t = sec ?? 1.4 + s.length * 0.06; this.el.firstChild.textContent = ''; this.el.lastChild.textContent = s; this.el.classList.add('vis'); }
  quiet() { this.q.length = 0; this.t = 0; this.el.classList.remove('vis'); }
  update(dt, g) {
    this.cool -= dt;
    if (g.playing && !g.sim.feather) {
      for (const [t, id, s] of TIPS) if (g.stats.time > t && g.stats.best < 9 && !this.q.length && this.t <= 0) if (this.once('t' + id, s)) break;
      for (const [y, s] of MILE) if (g.sim.cy > y && g.sim.still > 0.15) this.once('m' + y, s);
      this.stuck(dt, g);
      this.idle = g.sim.still > 0 && !g.moved ? this.idle + dt : 0;
      if (this.idle > 75) { this.idle = 0; this.say(this.pick('idle', IDLE)); }
    }
    if (this.t > 0) {
      this.t -= dt; this.shown = Math.min(this.txt.length, (this.shown || 0) + dt * 38);
      const n = Math.floor(this.shown); if (n !== this.last) { this.last = n; this.el.firstChild.textContent = this.txt.slice(0, n); this.el.lastChild.textContent = this.txt.slice(n); if (n % 3 === 0 && this.txt[n - 1] !== ' ') this.snd.blip(n); }
      if (this.t <= 0) this.el.classList.remove('vis');
    } else if (this.q.length) { this.txt = this.q.shift(); this.shown = 0; this.last = -1; this.t = 2.4 + this.txt.length * 0.062; this.el.firstChild.textContent = ''; this.el.lastChild.textContent = this.txt; this.el.classList.add('vis'); }
  }
}
