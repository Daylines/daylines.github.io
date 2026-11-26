// World scale. City code is written in "plan units" (a district tile is 8
// across); the scene renders plan units K times larger, while people and
// vehicles keep their real size. Raising K makes buildings, roads and trees
// bigger relative to the people walking among them.
export const K = 1.55;

// Building detail scale: windows, doors and trim are drawn this much bigger
// than their plan size, so facades read cleanly from a distance.
export const DETAIL = 1.35;

// People are drawn this much bigger than life-size models, and grow a little
// more when the camera is zoomed out (view.boost, set by the renderer), so
// they stay readable on the full-city view.
export const PERSON = 1.3;
export const view = {
  boost: 1,               // people enlargement when zoomed out
  density: 1,             // overall share of cars out (time of day)
  when: [0, 1, 0, 0],     // blend of morning / afternoon / evening / night
  pace: 1,                // walking pace multiplier (commute vs. evening stroll)
  sweep: -1,              // 0..1 while a time-of-day change sweeps across, else -1
  dayAngle: 0.5,          // sun/moon position: 0..1 sun across the sky, 1..2 moon
  timeScale: 1,           // simulation speed (timelapse during time changes)
  rain: 0,                // 0..1, eased when the rain toggle is flipped
};
