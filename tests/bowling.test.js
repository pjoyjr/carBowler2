const test = require("node:test");
const assert = require("node:assert/strict");
const { runningScore, frameTotals, rollMarks, recordRoll, drive } = require("../js/bowling.js");

// Play through the same rack transitions used by the game, without rendering.
function play(rolls) {
    const frames = [[]];
    let standing = 10;
    let done = false;
    for (const count of rolls) {
        assert.equal(done, false, "game ended too early");
        assert.ok(count <= standing, "not enough pins on the rack");
        standing -= count;
        const result = recordRoll(frames, count, standing);
        done = result.done;
        if (result.reset) standing = 10;
    }
    return { frames, standing, done };
}

for (const [name, rolls, score] of [
    ["all misses", Array(20).fill(0), 0],
    ["all open frames", Array(10).fill([9, 0]).flat(), 90],
    ["all five-pin spares", Array(21).fill(5), 150],
    ["perfect game", Array(12).fill(10), 300],
    ["mixed game", [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1], 167]
]) {
    test(name, () => {
        const { frames, done } = play(rolls);
        assert.equal(done, true);
        assert.equal(frames.length, 10);
        assert.equal(runningScore(frames), score);
        assert.equal(frameTotals(frames, done)[9], score);
    });
}

test("live score counts earned bonuses but unresolved frames stay blank", () => {
    assert.equal(runningScore([[10], [4]]), 18);
    assert.deepEqual(frameTotals([[10], [4]], false), [null, null]);
    assert.deepEqual(frameTotals([[10], [4, 6], [3]], false), [20, 33, null]);
    assert.deepEqual(frameTotals([[10], [10], [5]], false), [25, null, null]);
});

test("new game has no marks or totals", () => {
    assert.equal(runningScore([[]]), 0);
    assert.deepEqual(frameTotals([[]], false), [null]);
    assert.deepEqual(rollMarks([], 0), []);
});

test("miss, spare, strike and tenth-frame bonus notation", () => {
    assert.deepEqual(rollMarks([7, 0], 0), [7, "-"]);
    assert.deepEqual(rollMarks([0, 10], 0), ["-", "/"]);
    assert.deepEqual(rollMarks([10], 0), ["-", "X"]);
    assert.deepEqual(rollMarks([10, 7, 3], 9), ["X", 7, "/"]);
    assert.deepEqual(rollMarks([7, 3, 10], 9), [7, "/", "X"]);
    assert.deepEqual(rollMarks([10, 10, 10], 9), ["X", "X", "X"]);
});

test("keep standing pins for roll two, reset after open frame or strike", () => {
    assert.equal(play([6]).standing, 4);
    assert.equal(play([6, 1]).standing, 10);
    assert.deepEqual(play([10]).frames, [[10], []]);
});

test("tenth frame awards exactly the right bonus rolls and racks", () => {
    const tenth = (...rolls) => play([...Array(18).fill(0), ...rolls]);
    assert.equal(tenth(6, 3).done, true);
    assert.equal(tenth(6, 4).done, false);
    assert.equal(tenth(6, 4).standing, 10);
    assert.equal(tenth(10, 7).standing, 3);
    assert.equal(tenth(10, 10).standing, 10);
    assert.equal(tenth(10, 7, 3).done, true);
});

test("half a second of throttle and steering gives the same result at different step sizes", () => {
    const keys = new Set(["w", "d"]);
    for (const hz of [30, 60, 120, 144]) {
        const velocity = { x: 0, y: 3, z: 0 };
        let x = 0;
        for (let i = 0; i < hz / 2; i++) {
            drive(velocity, x, keys, 1 / hz);
            x += velocity.x / hz;
        }
        assert.ok(Math.abs(x - 22.5) < 1e-8);
        assert.equal(velocity.z, 45);
        assert.equal(velocity.y, 3);
    }
});

test("speed cap and both lane edges", () => {
    for (const [x, key] of [[-26, "a"], [26, "d"]]) {
        const velocity = { x: 0, z: 87.9 };
        drive(velocity, x, new Set(["w", key]), 1 / 120);
        assert.equal(velocity.z, 88);
        assert.equal(velocity.x, 0);
    }
});

test("boost accelerates faster and has a separate speed limit", () => {
    const velocity = { x: 0, z: 0 };
    const keys = new Set(["w"]);
    for (let i = 0; i < 30; i++) drive(velocity, 0, keys, 1 / 120, true);
    assert.equal(velocity.z, 45);
    for (let i = 0; i < 90; i++) drive(velocity, 0, keys, 1 / 120, true);
    assert.equal(velocity.z, 100);
    drive(velocity, 0, keys, 1 / 120);
    assert.equal(velocity.z, 88);
});
