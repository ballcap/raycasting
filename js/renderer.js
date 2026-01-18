import { TILE_SIZE } from './world.js';

export class Renderer {
    constructor(canvas, scale) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d", { willReadFrequently: true });
        this.scale = scale;
        this.width = canvas.width / scale;
        this.height = canvas.height / scale;

        // Buffer for high-performance pixel manipulation
        this.buffer = document.createElement('canvas');
        this.buffer.width = this.width;
        this.buffer.height = this.height;
        this.bCtx = this.buffer.getContext('2d');
        this.imgData = this.bCtx.createImageData(this.width, this.height);
        this.pixels = new Uint32Array(this.imgData.data.buffer);
        this.zBuf = new Float32Array(this.width);
    }

    render(player, level, assets, textures, levelNumber) {
        const hOff = player.z * 0.4;
        this.pixels.fill(0xFF000000); // Clear to Black
        this.ctx.fillStyle = "white";
        this.ctx.font = "14px Courier";
        this.ctx.fillText(`LEVEL: ${levelNumber + 1}`, 20, 70);
        this.ctx.fillText(`OBJ: ${level.objective}`, 20, 90);

        // 1. SKYBOX
        const skyW = assets.sky.width, skyH = assets.sky.height;
        for (let y = 0; y < this.height; y++) {
            if (y > this.height / 2 + hOff) break;
            for (let x = 0; x < this.width; x++) {
                let a = player.angle + player.fov * (x / this.width - 0.5);
                let tx = Math.floor((a / (2 * Math.PI)) * skyW) % skyW;
                if (tx < 0) tx += skyW;
                let ty = Math.floor(((y - hOff) / (this.height / 2)) * skyH) % skyH;
                if (ty < 0) ty = 0;
                this.pixels[y * this.width + x] = textures.sky[ty * skyW + tx] | 0xFF000000;
            }
        }

        // 2. FLOOR
        const fw = assets.floor.width, fh = assets.floor.height;
        const halfH = this.height / 2 + hOff;
        for (let y = Math.floor(halfH); y < this.height; y++) {
            let rd = (0.5 * this.height) / (y - halfH);
            let lx = Math.cos(player.angle - player.fov / 2), ly = Math.sin(player.angle - player.fov / 2);
            let rx = Math.cos(player.angle + player.fov / 2), ry = Math.sin(player.angle + player.fov / 2);
            for (let x = 0; x < this.width; x++) {
                let w = x / this.width;
                let fx = (player.x / TILE_SIZE) + rd * (lx + w * (rx - lx));
                let fy = (player.y / TILE_SIZE) + rd * (ly + w * (ry - ly));
                let tx = Math.floor(fw * (fx - Math.floor(fx))) % fw;
                let ty = Math.floor(fh * (fy - Math.floor(fy))) % fh;
                if (tx < 0) tx += fw; if (ty < 0) ty += fh;
                this.pixels[y * this.width + x] = textures.floor[ty * fw + tx] | 0xFF000000;
            }
        }

        // 3. WALLS
        const ww = assets.wall.width, wh = assets.wall.height;
        for (let x = 0; x < this.width; x++) {
            let ra = (player.angle - player.fov / 2) + (x / this.width) * player.fov;
            let rx = player.x, ry = player.y, d = 0, vx = Math.cos(ra), vy = Math.sin(ra);
            while (level.map[Math.floor(ry / TILE_SIZE)]?.[Math.floor(rx / TILE_SIZE)] === 0 && d < 800) {
                rx += vx; ry += vy; d++;
            }
            this.zBuf[x] = d;
            d *= Math.cos(ra - player.angle);
            let h = Math.floor((TILE_SIZE * this.height) / (d || 1));
            let yc = this.height / 2 + hOff;
            let y0 = Math.max(0, Math.floor(yc - h / 2));
            let y1 = Math.min(this.height - 1, Math.floor(yc + h / 2));
            let hitX = (Math.abs(rx % TILE_SIZE) < 1) ? ry : rx;
            let tx = Math.floor((hitX % TILE_SIZE) * (ww / TILE_SIZE)) % ww;
            for (let y = y0; y < y1; y++) {
                let ty = Math.floor(((y - (yc - h / 2)) * wh) / h) % wh;
                this.pixels[y * this.width + x] = textures.wall[ty * ww + tx] | 0xFF000000;
            }
        }

        // Push pixels to buffer then draw buffer to main canvas
        this.bCtx.putImageData(this.imgData, 0, 0);
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);

        // 4. SPRITES (Transparency via drawImage)
        level.sprites.forEach(s => {
            if (s.collected) return;
            let dx = s.x - player.x, dy = s.y - player.y;
            let dist = Math.sqrt(dx * dx + dy * dy);
            let sa = Math.atan2(dy, dx) - player.angle;
            while (sa > Math.PI) sa -= 2 * Math.PI;
            while (sa < -Math.PI) sa += 2 * Math.PI;

            if (Math.abs(sa) < player.fov) {
                // 1. Calculate screen position
                let sx = (0.5 * (sa / (player.fov / 2)) + 0.5) * this.canvas.width;
                let sh = (TILE_SIZE * this.canvas.height) / dist;
                let sy = (this.canvas.height - sh) / 2 + (player.z * (this.canvas.height / dist));

                // 2. FIXED OCCLUSION CHECK
                // We must map the screen X (800px) back to the buffer X (400px)
                const bufferX = Math.floor((sx / this.canvas.width) * this.width);

                // Only draw if the sprite is closer than the wall stored in zBuf
                if (bufferX >= 0 && bufferX < this.width && dist < this.zBuf[bufferX]) {
                    const img = s.type === 'enemy' ? assets.enemy : assets.sprite;
                    if (s.type === 'enemy') {
                        this.ctx.drawImage(img, (s.frame || 0) * 64, 0, 64, 64, sx - sh / 4, sy, sh / 2, sh);
                    } else {
                        this.ctx.drawImage(img, sx - sh / 4, sy, sh / 2, sh);
                    }
                }
            }
        });
    }
}