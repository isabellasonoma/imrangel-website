// The shots of the looping film, in order: whose boat, from where, from which second of the race, for how long.
// The page uses the same list to carry on in 3D from the moment the film had reached.
export const SHOTS = [
  { boat: 3, view: 'chase', from: 76, seconds: 5 },
  { boat: 0, view: 'chase', from: 30, seconds: 4 },
  { boat: 3, view: 'deck', from: 98, seconds: 4 },
  { boat: 2, view: 'above', from: 150, seconds: 4 },
];

export function shotAt(seconds) {
  let left = seconds;
  for (const shot of SHOTS) {
    if (left < shot.seconds) return { ...shot, time: shot.from + left };
    left -= shot.seconds;
  }
  return { ...SHOTS[0], time: SHOTS[0].from };
}
