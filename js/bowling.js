// Shared by the browser game and Node's test runner.
const Bowling = (() => {
    // Count rolls immediately, including any strike/spare bonuses earned so far.
    function runningScore(frames) {
        return frames.reduce((total, rolls, i) => {
            const bonus = i === 9 ? 0 : rolls[0] === 10 ? 2 : rolls[0] + rolls[1] === 10 ? 1 : 0;
            const following = frames.slice(i + 1, i + 3).flat();
            return total + rolls.concat(following.slice(0, bonus)).reduce((sum, n) => sum + n, 0);
        }, 0);
    }

    function rollMarks(rolls, i) {
        const marks = rolls.map((n, j) => {
            const second = j === 1 && rolls[0] !== 10 || j === 2 && rolls[0] === 10 && rolls[1] !== 10;
            if (second && rolls[j - 1] + n === 10) return "/";
            return n === 10 ? "X" : n || "-";
        });
        if (i < 9 && rolls[0] === 10) marks.unshift("-");
        return marks;
    }

    function frameTotals(frames, done) {
        let cumulative = 0;
        return frames.map((rolls, i) => {
            // Leave the frame total blank until its bonus rolls are known.
            const strike = rolls[0] === 10;
            const spare = rolls[0] + rolls[1] === 10;
            const bonus = strike ? 2 : spare ? 1 : 0;
            const following = frames.slice(i + 1, i + 3).flat();
            const settled = i === 9 ? done : (strike || rolls.length === 2) && following.length >= bonus;
            if (settled) {
                cumulative += rolls.concat(following.slice(0, bonus)).reduce((sum, n) => sum + n, 0);
            }
            return settled ? cumulative : null;
        });
    }

    function recordRoll(frames, count, remaining) {
        let done = false;
        const rolls = frames[frames.length - 1];
        rolls.push(count);
        let reset = remaining === 0;
        if (frames.length === 10) {
            done = rolls.length === 3 || (rolls.length === 2 && rolls[0] + rolls[1] < 10);
        } else if (reset || rolls.length === 2) {
            frames.push([]);
            reset = true;
        }
        return { done, reset };
    }

    function drive(velocity, x, keys, step, boosting = false) {
        if (boosting) velocity.z = Math.min(100, velocity.z + 180 * step);
        else if (keys.has("w")) velocity.z = Math.min(88, velocity.z + 90 * step);
        const direction = Number(keys.has("d")) - Number(keys.has("a"));
        velocity.x = (Math.max(-26, Math.min(26, x + direction * 45 * step)) - x) / step;
    }

    return { runningScore, rollMarks, frameTotals, recordRoll, drive };
})();

if (typeof module !== "undefined") module.exports = Bowling;
