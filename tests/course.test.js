const test = require("node:test");
const assert = require("node:assert/strict");
const { courseProfile } = require("../js/course.js");

test("ramp starts flush with the lane and ends at the launch collider lip", () => {
    const { seam, top, angle, lipZ, lipY } = courseProfile();
    assert.ok(seam < lipZ);
    assert.equal(top, 5.75 + 5);
    for (const [z, y] of [[seam, top], [lipZ, lipY]]) {
        const normalDistance = (y - 7.5) * Math.cos(angle) - (z + 11) * Math.sin(angle);
        assert.ok(Math.abs(normalDistance - 5) < 1e-9);
    }
    const alongRamp = (lipZ + 11) * Math.cos(angle) + (lipY - 7.5) * Math.sin(angle);
    assert.ok(Math.abs(alongRamp - 35) < 1e-9);
});
