// Neon Ronin — Dojo Clash: every number the game runs on.
// One place for the arena, the fighters and their moves, so tuning never
// means hunting through the fight code.
'use strict';

const CFG = {
  width: 1280,
  height: 800,
  groundY: 648,
  floorLeft: 70,
  floorRight: 1210,
  gravity: 0.55,
  walkPush: 2.2,
  roundTime: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
  hitStopLight: 3,
  hitStopHeavy: 7,
};

// A move: how long it takes to come out, how long it can hit, how long it
// leaves you open, how far it reaches, what it deals and how far it throws.
const MOVES = {
  punch: { startup: 4, active: 3, recover: 8, range: 74, damage: 6, push: 5, meter: 8, stop: 3 },
  kick: { startup: 8, active: 4, recover: 13, range: 104, damage: 10, push: 9, meter: 12, stop: 5 },
  special: { startup: 12, active: 2, recover: 20, range: 0, damage: 15, push: 12, meter: 0, stop: 7 },
};

const FIGHTERS = {
  kaze: {
    name: 'KAZE',
    title: 'The Swift Ronin',
    color: '#4fc3ff',
    dark: '#1b6fb8',
    accent: '#bfe9ff',
    speed: 4.6,
    jump: 12.5,
    width: 54,
    height: 148,
    specialName: 'Gale Slash',
    specialKind: 'blade',
  },
  goro: {
    name: 'GORO',
    title: 'The Oni Brawler',
    color: '#ff5d47',
    dark: '#a32e1d',
    accent: '#ffd2c2',
    speed: 3.5,
    jump: 11.0,
    width: 66,
    height: 162,
    specialName: 'Quake Slam',
    specialKind: 'wave',
  },
};
