const Menu = (() => {
    const get = id => document.getElementById(id);
    const defaults = { Accelerate: "w", Left: "a", Right: "d", Boost: " ", Scoreboard: "f" };
    const levels = { Master: 80, Effects: 75, UI: 60 };
    const keys = { ...defaults };
    const scores = [];
    try {
        const saved = JSON.parse(localStorage.getItem("bowling.settings"));
        Object.assign(keys, saved?.keys);
        Object.assign(levels, saved?.levels);
        scores.push(...JSON.parse(sessionStorage.getItem("bowling.scores") || "[]"));
    } catch { /* Storage can be disabled in private browsing. */ }

    const sounds = {};
    for (const name of ["click", "boost", "pins"]) {
        sounds[name] = new Audio("audio/" + name + ".wav");
    }
    function volume(name) {
        return levels.Master * levels[name === "click" ? "UI" : "Effects"] / 10000;
    }
    function sound(name) {
        const clip = sounds[name];
        clip.volume = volume(name);
        clip.currentTime = 0;
        clip.play().catch(() => {});
    }
    document.addEventListener("click", event => {
        if (event.target.closest("button:not(#boost)")) sound("click");
    }, true);

    const label = key => key === " " ? "Space" : key.toUpperCase();
    const settings = get("settings");
    const hint = get("hint");
    let binding = null;
    function refresh() {
        for (const action of Object.keys(keys)) {
            get("key-" + action).textContent = binding === action ? "Press key" : label(keys[action]);
        }
        get("score-toggle").firstElementChild.textContent = label(keys.Scoreboard);
        get("score-toggle").setAttribute("aria-keyshortcuts", keys.Scoreboard === " " ? "Space" : keys.Scoreboard);
        get("boost").textContent = label(keys.Boost) + "  /  Boost";
        const controls = document.querySelector(".controls");
        controls.replaceChildren();
        for (const action of ["Accelerate", "Left", "Right", "Boost"]) {
            const key = document.createElement("kbd");
            key.textContent = label(keys[action]);
            controls.append(key, " " + action + "  ");
        }
    }
    function save() {
        try { localStorage.setItem("bowling.settings", JSON.stringify({ keys, levels })); } catch {}
        refresh();
    }
    for (const channel of Object.keys(levels)) {
        const row = document.createElement("label");
        const slider = document.createElement("input");
        slider.type = "range";
        slider.id = "level-" + channel;
        const value = document.createElement("output");
        function update() {
            levels[channel] = Number(slider.value);
            value.textContent = slider.value + "%";
            for (const name of Object.keys(sounds)) sounds[name].volume = volume(name);
        }
        slider.value = levels[channel];
        update();
        slider.oninput = update;
        slider.onchange = () => {
            save();
            sound(channel === "Effects" ? "boost" : "click");
        };
        row.append(channel, slider, value);
        get("mixer").append(row);
    }
    for (const action of Object.keys(keys)) {
        const row = document.createElement("label");
        const button = document.createElement("button");
        button.id = "key-" + action;
        button.onclick = () => {
            binding = action;
            hint.textContent = "Press a key for " + action + " or Esc to cancel.";
            refresh();
        };
        row.append(action, button);
        get("bindings").append(row);
    }
    function cancelBinding() {
        binding = null;
        hint.textContent = "Select a control to change its key.";
        refresh();
    }
    settings.onclose = cancelBinding;
    settings.addEventListener("keydown", event => {
        if (!binding || event.key === "Tab") return;
        event.preventDefault();
        if (event.key === "Escape") return cancelBinding();
        const key = event.key.toLowerCase();
        if (event.ctrlKey || event.metaKey || event.altKey || !/^( |[a-z0-9]|arrow(left|right|up|down)|shift)$/.test(key)) {
            hint.textContent = "Use a letter, number, arrow, Shift or Space.";
            return;
        }
        const other = Object.keys(keys).find(action => keys[action] === key);
        if (other && other !== binding) {
            hint.textContent = label(key) + " is already assigned to " + other + ".";
            return;
        }
        keys[binding] = key;
        cancelBinding();
        save();
    });
    get("defaults").onclick = () => {
        Object.assign(keys, defaults);
        for (const [channel, level] of Object.entries({ Master: 80, Effects: 75, UI: 60 })) {
            const slider = get("level-" + channel);
            slider.value = level;
            slider.oninput();
        }
        cancelBinding();
        save();
    };
    get("settings-open").onclick = () => settings.showModal();
    document.querySelectorAll(".accept").forEach(button => {
        button.onclick = () => button.closest("dialog").close();
    });
    get("scores-open").onclick = () => {
        const list = get("ranking");
        list.replaceChildren();
        get("empty").hidden = scores.length > 0;
        scores.forEach(({ player, score, car }, i) => {
            const row = document.createElement("li");
            const points = document.createElement("b");
            points.textContent = score;
            row.append((i + 1) + ".  " + player + " / " + car, points);
            list.append(row);
        });
        get("scores").showModal();
    };
    function finish(player, score, car) {
        scores.push({ player, score, car });
        scores.sort((a, b) => b.score - a.score);
        scores.splice(10);
        try { sessionStorage.setItem("bowling.scores", JSON.stringify(scores)); } catch {}
        get("menu-open").textContent = "Main menu";
        get("menu-open").onclick = () => location.reload();
        get("boost").hidden = true;
        if (get("scoreboard").hidden) get("score-toggle").click();
    }
    get("menu-open").onclick = () => get("pause").showModal();
    get("quit").onclick = () => location.reload();
    refresh();
    return { keys, sound, finish };
})();
