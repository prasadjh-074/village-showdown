// Clock, input and rendering are separate so no delayed callbacks can score a stale round.
export const MOVES = ['Rock', 'Paper', 'Scissors'];
export const TARGET = 5;
export function throwForMerchant(random = crypto) {
  const byte = new Uint8Array(1);
  do {
    random.getRandomValues(byte);
  } while (byte[0] === 255);
  return byte[0] % 3; // 85 equally likely values for each play.
}
export function outcome(player, rival) {
  return [0, 1, -1][(player - rival + 3) % 3];
}
export class Match {
  constructor(choose = throwForMerchant) {
    this.choose = choose;
    this.reset();
  }
  reset() {
    this.you = this.them = 0;
    this.round = 1;
    this.player = this.rival = -1;
    this.result = null;
    this.phase = 'ready';
    this.beat = -1;
    this.since = 0;
  }
  play(index, now, reduced = false) {
    if (this.phase !== 'ready' || !Number.isInteger(index) || !MOVES[index]) return false;
    this.player = index;
    this.rival = this.choose();
    this.phase = 'count';
    this.since = now;
    this.step = reduced ? 200 : 325;
    this.beat = 0;
    this.result = null;
    return true;
  }
  advance(now) {
    const t = now - this.since;
    if (this.phase === 'count') {
      this.beat = Math.min(3, Math.floor(t / this.step));
      if (this.beat === 3) {
        this.phase = 'shoot';
        this.since = now;
      }
    } else if (this.phase === 'shoot' && t >= 260) {
      this.phase = 'result';
      this.result = outcome(this.player, this.rival);
      this.you += Number(this.result === 1);
      this.them += Number(this.result === -1);
      this.since = now;
    } else if (this.phase === 'result' && t >= 1350) {
      this.phase = this.you === TARGET || this.them === TARGET ? 'finished' : 'ready';
      if (this.phase === 'ready') this.round++;
      this.since = now;
      this.beat = -1;
    }
  }
}
