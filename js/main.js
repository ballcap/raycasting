import { Input } from './input.js';
import { Renderer } from './renderer.js';
import { LEVELS } from './world.js';
import { updateEntities } from './physics.js';

const renderer = new Renderer(document.getElementById("gameCanvas"), 2);
const input = new Input();
let gameState = 'TITLE', currentLevel = 0;
let player = {
    x: 1 * 64 + 32, // Start in Grid (1, 1)
    y: 1 * 64 + 32,
    z: 0, zVel: 0, angle: 0, fov: Math.PI/3, speed: 3.5, rotSpeed: 0.05, invuln: 0
};

// Create a state object to share between modules
const stateManager = {
    health: 100,
    score: 0,
    flash: 0
};

const assets = { floor: new Image(), wall: new Image(), sprite: new Image(), enemy: new Image(), sky: new Image() };
assets.floor.src = "assets/map.png"; assets.wall.src = "assets/wall_texture.png";
assets.sprite.src = "assets/sprite.png"; assets.enemy.src = "assets/enemy.png"; assets.sky.src = "assets/skybox.png";

const textures = { floor: null, wall: null, sky: null };
let loaded = 0;

Object.keys(assets).forEach(k => assets[k].onload = () => { if (++loaded === 5) {
    Object.keys(textures).forEach(t => {
        if (!assets[t]) return;
        const c = document.createElement('canvas'); c.width = assets[t].width; c.height = assets[t].height;
        const x = c.getContext('2d'); x.drawImage(assets[t], 0, 0);
        textures[t] = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer);
    });
    gameLoop();
}});

function gameLoop() {
    if (gameState === 'TITLE') {
        // Use the helper you already have instead of the missing function
        renderScreen("black", "white", "2026 RAYCASTER - PRESS ENTER");

        if (input.isPressed('Enter')) {
            currentLevel = 0;
            player.x = 1 * 64 + 32;
            player.y = 1 * 64 + 32;
            gameState = 'PLAYING';
        }
    }
        else if (gameState === 'TRANSITION') {
            renderScreen("blue", "white", `LEVEL ${currentLevel + 1} COMPLETE! PRESS ENTER`);

            if (input.isPressed('Enter')) {
                // FIX 1: Manually clear the key so it doesn't "leak" into the next frame
                input.keys['Enter'] = false;

                if (currentLevel < LEVELS.length - 1) {
                    currentLevel++;

                    // FIX 2: Explicitly reset level data to ensure it's fresh
                    const nextLevel = LEVELS[currentLevel];
                    player.x = 1 * 64 + 32;
                    player.y = 1 * 64 + 32;
                    player.z = 0;
                    player.angle = 0;

                    gameState = 'PLAYING';
                    console.log("Started Level:", currentLevel);
                } else {
                    gameState = 'WIN';
                }
            }
        }
        else if (gameState === 'PLAYING') {
            updateEntities(player, LEVELS[currentLevel], input, gameState, stateManager);

            // FIX 3: Robust Completion Check
            const pickups = LEVELS[currentLevel].sprites.filter(s => s.type === 'pickup');

            // Only trigger completion if there WERE pickups and they are ALL collected
            if (pickups.length > 0 && pickups.every(s => s.collected)) {
                gameState = 'TRANSITION';
                // Clear keys again to prevent skipping the transition screen
                input.keys['Enter'] = false;
            }

            renderer.render(player, LEVELS[currentLevel], assets, textures, currentLevel, stateManager);
        }
    else if (gameState === 'GAMEOVER') {
        renderScreen("black", "red", "GAME OVER - PRESS ENTER");
        if (input.isPressed('Enter')) location.reload();
    }
    else if (gameState === 'WIN') {
        renderScreen("gold", "black", "YOU WIN! - PRESS ENTER");
        if (input.isPressed('Enter')) location.reload();
    }

    requestAnimationFrame(gameLoop);
}

// Ensure the helper function is updated to be clear
function renderScreen(bgColor, textColor, message) {
    const ctx = renderer.ctx;
    const canv = ctx.canvas;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canv.width, canv.height);
    ctx.fillStyle = textColor;
    ctx.font = "24px Courier New";
    ctx.textAlign = "center";
    ctx.fillText(message, canv.width / 2, canv.height / 2);
    ctx.textAlign = "left";
}

// In main.js, after assets are loaded
function fixSpritePlacements() {
    LEVELS.forEach(level => {
        level.sprites.forEach(s => {
            // If sprite is in a wall, nudge it until it's safe
            if (!isSafe(s.x, s.y, level.map)) {
                console.warn(`Sprite at ${s.x},${s.y} was stuck! Fixing...`);
                // Find first available '0' in the map
                for (let y = 0; y < level.map.length; y++) {
                    for (let x = 0; x < level.map[y].length; x++) {
                        if (level.map[y][x] === 0) {
                            s.x = x * TILE_SIZE + 32;
                            s.y = y * TILE_SIZE + 32;
                            return; // Fixed
                        }
                    }
                }
            }
        });
    });
}