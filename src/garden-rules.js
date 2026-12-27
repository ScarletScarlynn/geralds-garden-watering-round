export function isPointInRect(rect, point) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}

export function createBed({ id, x, y, w, h, target = 1 }) {
  return {
    id,
    x,
    y,
    w,
    h,
    target,
    water: 0,
    bloomed: false
  };
}

export function createGarden(bedDefs, options = {}) {
  const config = {
    dropSpeed: 120,        // logical px per second
    dropRadius: 6,
    pointsPerDrop: 10,
    pointsPerBloom: 50,
    spillPenalty: 5,
    ...options
  };

  const beds = bedDefs.map((bedDef) => createBed(bedDef));

  return {
    beds,
    drops: [],
    caughtDrops: 0,
    spilledDrops: 0,
    bedsBloomed: 0,
    nextDropId: 1,
    score: 0,
    config
  };
}

export function getBedAtPoint(garden, x, y) {
  return garden.beds.find((bed) =>
    isPointInRect(bed, { x, y })
  ) || null;
}

export function spawnDrop(garden, x, y) {
  const drop = {
    id: garden.nextDropId++,
    x,
    y,
    radius: garden.config.dropRadius,
    speed: garden.config.dropSpeed,
    resolved: false
  };
  garden.drops.push(drop);
  return drop;
}

export function catchDrop(garden, drop, bed) {
  drop.resolved = true;
  bed.water += 1;
  garden.caughtDrops += 1;
  garden.score += garden.config.pointsPerDrop;

  if (!bed.bloomed && bed.water >= bed.target) {
    bed.bloomed = true;
    garden.bedsBloomed += 1;
    garden.score += garden.config.pointsPerBloom;
  }
}

export function spillDrop(garden, drop) {
  drop.resolved = true;
  garden.spilledDrops += 1;
  garden.score = Math.max(0, garden.score - garden.config.spillPenalty);
}

export function updateGarden(garden, deltaMs, groundY) {
  const seconds = deltaMs / 1000;

  for (const drop of garden.drops) {
    if (drop.resolved) continue;

    const startY = drop.y;
    drop.y += drop.speed * seconds;
    const endY = drop.y;

    let hitBed = null;
    for (const bed of garden.beds) {
      if (drop.x >= bed.x && drop.x <= bed.x + bed.w) {
        const minY = Math.min(startY, endY);
        const maxY = Math.max(startY, endY);
        if (maxY >= bed.y && minY <= bed.y + bed.h) {
          hitBed = bed;
          break;
        }
      }
    }

    if (hitBed) {
      catchDrop(garden, drop, hitBed);
    } else if (drop.y + drop.radius >= groundY) {
      spillDrop(garden, drop);
    }
  }

  garden.drops = garden.drops.filter((drop) => !drop.resolved);
}

export function isRoundComplete(garden) {
  return garden.beds.every((bed) => bed.bloomed);
}

export function getGardenReport(garden) {
  return {
    beds: garden.beds.map((bed) => ({
      id: bed.id,
      water: bed.water,
      target: bed.target,
      bloomed: bed.bloomed
    })),
    bedsBloomed: garden.bedsBloomed,
    totalBeds: garden.beds.length,
    caughtDrops: garden.caughtDrops,
    spilledDrops: garden.spilledDrops,
    score: garden.score,
    roundComplete: isRoundComplete(garden)
  };
}
