import { TILE_SIZE, isSafe } from './world.js';

export function updateEntities(player, level, input, gameState, stateManager) {
    if (gameState !== 'PLAYING') return;

    // 1. Player Physics & Jump
    if (input.isPressed("Space") && !player.isJumping) {
        player.zVel = 14;
        player.isJumping = true;
    }
    player.z += player.zVel;
    player.zVel -= 0.9; // Gravity
    if (player.z <= 0) {
        player.z = 0; player.zVel = 0; player.isJumping = false;
    }

    // 2. Player Movement (Sliding Collision)
    let dx = 0, dy = 0;
    if (input.isPressed('ArrowLeft')) player.angle -= player.rotSpeed;
    if (input.isPressed('ArrowRight')) player.angle += player.rotSpeed;
    if (input.isPressed('ArrowUp')) {
        dx = Math.cos(player.angle) * player.speed;
        dy = Math.sin(player.angle) * player.speed;
    }
    if (input.isPressed('ArrowDown')) {
        dx = -Math.cos(player.angle) * player.speed;
        dy = -Math.sin(player.angle) * player.speed;
    }

    if (isSafe(player.x + dx, player.y, level.map)) player.x += dx;
    if (isSafe(player.x, player.y + dy, level.map)) player.y += dy;

    // 3. Invincibility Timer
    if (player.invuln > 0) player.invuln--;

    // 4. Sprite AI & Interaction
    level.sprites.forEach(s => {
        if (s.collected) return;
        const dist = Math.hypot(player.x - s.x, player.y - s.y);

        if (s.type === 'enemy') {
            s.frame = Math.floor(Date.now() / 250) % 2;

            // Chase Logic
            if (dist < 400 && dist > 35) {
                const angle = Math.atan2(player.y - s.y, player.x - s.x);
                const ex = Math.cos(angle) * s.speed;
                const ey = Math.sin(angle) * s.speed;

                // Enemy-Wall Collision
                if (isSafe(s.x + ex, s.y, level.map)) s.x += ex;
                if (isSafe(s.x, s.y + ey, level.map)) s.y += ey;
            }

            // COMBAT COLLISION
            if (dist < 40) {
                // If player is jumping and falling onto the enemy
                if (player.z > 15 && player.zVel < 0) {
                    s.collected = true; // "Kill" enemy
                    stateManager.score += 50;
                    player.zVel = 10; // Bounce player up
                }
                // If player is on the ground and not invincible
                else if (player.z < 20 && player.invuln <= 0) {
                    stateManager.health -= 20;
                    player.invuln = 60; // 1 second i-frames
                    stateManager.flash = 0.5; // Trigger red flash
                }
            }
        } else if (s.type === 'pickup' && dist < 35) {
            s.collected = true;
            stateManager.score += 10;
        }
    });
}