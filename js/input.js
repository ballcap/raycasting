// js/input.js
export class Input {
    constructor() {
        this.keys = {};
        window.addEventListener("keydown", (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener("keyup", (e) => {
            this.keys[e.code] = false;
        });
    }

    isPressed(code) {
        return !!this.keys[code];
    }
    
    // Add this professional helper
    clear(code) {
        this.keys[code] = false;
    }
}