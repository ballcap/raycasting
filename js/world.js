export const TILE_SIZE = 64;

/**
 * Converts a multi-line string into a 2D array of numbers.
 */
const parseMap = (str) =>
    str.trim().split('\n').map(row =>
        row.trim().split('').map(char => parseInt(char))
    );

/**
 * Converts Grid coordinates (1,1) to Pixel centers (96,96).
 */
const pos = (gridX, gridY) => ({
    x: gridX * TILE_SIZE + TILE_SIZE / 2,
    y: gridY * TILE_SIZE + TILE_SIZE / 2
});

export const LEVELS = [
    {
        // Now you can literally see the map shape!
        map: parseMap(`
            1111111111
            1000000001
            1011111101
            1000000001
            1111111111
        `),
        sprites: [
            { ...pos(1, 1), type: 'pickup', collected: false },
            { ...pos(8, 3), type: 'enemy', speed: 0.8, frame: 0, collected: false }
        ],
        objective: "FIND THE GOLD ORB"
    },
    {
        map: parseMap(`
            111111111
            100000001
            101111101
            101000101
            100000001
            111111111
        `),
        sprites: [
            { ...pos(4, 4), type: 'pickup', collected: false },
            { ...pos(1, 4), type: 'enemy', speed: 1.2, frame: 0, collected: false }
        ],
        objective: "ESCAPE THE MAZE"
    }
];

export function isSafe(x, y, map) {
    const gx = Math.floor(x / TILE_SIZE);
    const gy = Math.floor(y / TILE_SIZE);
    // Safety check for array boundaries
    if (gy < 0 || gy >= map.length || gx < 0 || gx >= map[0].length) return false;
    return map[gy][gx] === 0;
}