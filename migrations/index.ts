import * as migration_20260505_232429 from './20260505_232429';

export const migrations = [
  {
    up: migration_20260505_232429.up,
    down: migration_20260505_232429.down,
    name: '20260505_232429'
  },
];
