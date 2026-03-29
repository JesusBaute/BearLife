function getGameContainerSize() {
  const container = document.getElementById("juego");
  if (container) {
    const rect = container.getBoundingClientRect();
    return {
      width: Math.max(Math.floor(rect.width), 300),
      height: Math.max(Math.floor(rect.height), 300),
    };
  }
  return {
    width: Math.max(window.innerWidth - 100, 300),
    height: Math.max(window.innerHeight - 100, 300),
  };
}

const gameSize = getGameContainerSize();
const config = {
  type: Phaser.AUTO,
  width: gameSize.width,
  height: gameSize.height,
  parent: "juego",
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: {
    preload: preload,
    create: create,
    update: update,
  },
};

function resizeGame(gameInstance) {
  const container = document.getElementById("juego");
  if (!gameInstance || !gameInstance.scale || !container) return;

  const rect = container.getBoundingClientRect();
  const width = Math.max(Math.floor(rect.width), 300);
  const height = Math.max(Math.floor(rect.height), 300);
  gameInstance.scale.resize(width, height);
  if (
    gameInstance.scene.scenes[0] &&
    gameInstance.scene.scenes[0].cameras.main
  ) {
    gameInstance.scene.scenes[0].cameras.main.setViewport(0, 0, width, height);
  }
}

const game = new Phaser.Game(config);

// — Configuración general del mundo —
let player, cursors, wasdKeys, shift, background;
let fondoX = 5000, // ancho del mapa del mundo
  fondoY = 5000; // alto del mapa del mundo
const numTrees = 100; // cantidad de árboles en el mapa
const SPRITE_SCALE = 1.05; // escala base del jugador
const RESOURCE_SCALE = 0.8; // escala de recursos como oro/hierro
const TREE_SCALE = 1.25; // escala de los árboles
const ROCK_SCALE = 0.85; // escala de las rocas
const HOSTILE_SCALE = 2.0; // factor de escala para animales hostiles
const PASSIVE_ANIMAL_SCALE = 1.5; // factor de escala para animales pasivos
let lives = 5; // vidas iniciales del jugador
let speed = 100; // velocidad base de movimiento del jugador
const ATTACK_RANGE = 200; // distancia máxima para interactuar/atacar objetos
let posX, posY;

// — Estado de juego —
let gameStarted = false; // controla si el juego comenzó desde el menú
let inventory = {}; // inventario del jugador
let passiveAnimals;
let hostileAnimals;
let animationsCreated = false;
const numRocks = 0; // cantidad inicial de rocas explotables
const numGold = 20; // cantidad inicial de depósitos de oro
const numIron = 20; // cantidad inicial de depósitos de hierro

// — Configuración de los animales —
let hostilesSpeed = 90; // velocidad base de los animales hostiles
let animalSpeed = 100; // velocidad base de los animales pasivos
const detectionRange = 500; // rango en el que los hostiles detectan al jugador
const numPassiveAnimals = 100; // número de animales pasivos en el mundo
const numHostileAnimals = 50; // número de animales hostiles en el mundo

// — Inventario y UI —
let inventoryVisible = false;
let inventoryBackground;
let inventorySlots = [];
const inventorySlotSize = 40; // tamaño de cada ranura del inventario

// — Ciclo día/noche y HUD —
let overlay;
let dayTime = true;
const dayNightTransitionSpeed = 0.0001; // velocidad de transición día/noche
let survivalTime = 0; // tiempo sobrevivido
let timeText;
let heartImages = [];
let winProgressText;
let gameActive = true;

// — Objetivos de recursos —
const WIN_MADERA = 50; // madera necesaria para ganar
const WIN_HIERRO = 20; // hierro necesario para ganar
const WIN_ORO = 20; // oro necesario para ganar

// ─── PRELOAD ──────────────────────────────────────────────────────────────────

function preload() {
  this.load.spritesheet("player", "./img/oso.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.image("vida", "./img/corazon.png");
  this.load.image("grass", "./img/grass.png");
  this.load.image("arbol", "./img/arbol.png");
  this.load.image("tocon", "./img/arbol_tronco.png");
  this.load.image("maderaItem", "./img/madera.png");
  this.load.image("piedraItem", "./img/piedraItem.png");
  this.load.image("oroItem", "./img/oroItem.png");
  this.load.image("hierroItem", "./img/hierroItem.png");
  this.load.image("rock", "./img/piedraMena.png");
  this.load.image("gold", "./img/oro.png");
  this.load.image("iron", "./img/hierro.png");
  this.load.image("inventory", "./img/inventario 2.png");
  this.load.image("carne", "./img/carne.png");

  this.load.spritesheet("gat", "./img/gato.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("rabbit", "./img/conejo.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("pig", "./img/chancho.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("cow", "./img/vaca.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("chicken", "./img/gallina.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("sheep", "./img/oveja.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("boar", "./img/jabali.png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  this.load.spritesheet("wolf", "./img/lobo.png", {
    frameWidth: 64,
    frameHeight: 32,
  });
  this.load.spritesheet("tiger", "./img/tigre.png", {
    frameWidth: 55,
    frameHeight: 27,
  });

  const loadingText = this.add
    .text(window.innerWidth / 2, window.innerHeight / 2, "Cargando...", {
      font: "32px Pixelify Sans",
      fill: "#ffffff",
    })
    .setOrigin(0.5);

  this.load.on("progress", (value) => {
    loadingText.setText("Cargando... " + Math.round(value * 100) + "%");
  });
}

// ─── PLAYER ───────────────────────────────────────────────────────────────────

function createPlayer(scene) {
  player = scene.physics.add.sprite(300, 400, "player").setScale(SPRITE_SCALE);
  player.setCollideWorldBounds(true);
  player.body.setSize(player.displayWidth * 0.5, player.displayHeight * 0.7);
  player.body.setOffset(player.displayWidth * 0.25, player.displayHeight * 0.2);

  scene.anims.create({
    key: "bear_walk",
    frames: scene.anims.generateFrameNumbers("player", { start: 0, end: 4 }),
    frameRate: 12,
    repeat: -1,
  });

  player.anims.play("bear_walk");
}

function setHitbox(
  sprite,
  widthFactor,
  heightFactor,
  offsetXFactor,
  offsetYFactor,
) {
  if (!sprite.body) return;
  sprite.body.setSize(
    sprite.displayWidth * widthFactor,
    sprite.displayHeight * heightFactor,
  );
  sprite.body.setOffset(
    sprite.displayWidth * offsetXFactor,
    sprite.displayHeight * offsetYFactor,
  );
}

function createAnimalAnimations(scene) {
  if (animationsCreated) return;

  const passiveTypes = [
    {
      key: "rabbit",
      anim: "rabbit_walk",
      frames: { start: 0, end: 3 },
      frameRate: 9,
    },
    {
      key: "gat",
      anim: "gat_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
    },
    {
      key: "pig",
      anim: "pig_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
    },
    {
      key: "chicken",
      anim: "chicken_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
    },
    {
      key: "cow",
      anim: "cow_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
    },
    {
      key: "sheep",
      anim: "sheep_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
    },
  ];

  passiveTypes.forEach((type) => {
    if (!scene.anims.exists(type.anim)) {
      scene.anims.create({
        key: type.anim,
        frames: scene.anims.generateFrameNumbers(type.key, type.frames),
        frameRate: type.frameRate,
        repeat: -1,
      });
    }
  });

  const hostileTypes = [
    {
      key: "wolf",
      anim: "wolf_walk",
      frames: { start: 0, end: 4 },
      frameRate: 6,
    },
    {
      key: "boar",
      anim: "boar_walk",
      frames: { start: 0, end: 3 },
      frameRate: 6,
    },
    {
      key: "tiger",
      anim: "tiger_walk",
      frames: { start: 0, end: 3 },
      frameRate: 6,
    },
  ];

  hostileTypes.forEach((type) => {
    if (!scene.anims.exists(type.anim)) {
      scene.anims.create({
        key: type.anim,
        frames: scene.anims.generateFrameNumbers(type.key, type.frames),
        frameRate: type.frameRate,
        repeat: -1,
      });
    }
  });

  animationsCreated = true;
}

// ─── HUD ──────────────────────────────────────────────────────────────────────

function createHUD(scene) {
  const camW = scene.cameras.main.width;

  scene.add
    .rectangle(0, 0, camW, 52, 0x000000, 0.55)
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(10);

  heartImages = [];
  for (let i = 0; i < lives; i++) {
    const heart = scene.add.image(18 + i * 32, 28, "vida").setScale(1.05);
    heart.setScrollFactor(0).setDepth(11);
    heartImages.push(heart);
  }

  timeText = scene.add
    .text(camW - 16, 26, "Tiempo: 0s", {
      fontSize: "18px",
      fill: "#ffffff",
      fontFamily: "Pixelify Sans",
      stroke: "#000000",
      strokeThickness: 3,
    })
    .setOrigin(1, 0.5)
    .setScrollFactor(0)
    .setDepth(11);

  winProgressText = scene.add
    .text(camW / 2, 26, "", {
      fontSize: "16px",
      fill: "#f5c542",
      fontFamily: "Pixelify Sans",
      stroke: "#000000",
      strokeThickness: 2,
    })
    .setOrigin(0.5, 0.5)
    .setScrollFactor(0)
    .setDepth(11);

  updateWinProgress();
}

function updateWinProgress() {
  if (!winProgressText) return;
  const m = inventory["maderaItem"]?.quantity || 0;
  const h = inventory["hierroItem"]?.quantity || 0;
  const o = inventory["oroItem"]?.quantity || 0;
  winProgressText.setText(
    `Madera ${m}/${WIN_MADERA}   Hierro ${h}/${WIN_HIERRO}   Oro ${o}/${WIN_ORO}`,
  );
}

function addHeartToHUD(scene) {
  const heart = scene.add
    .image(18 + heartImages.length * 32, 28, "vida")
    .setScale(1.05);
  heart.setScrollFactor(0).setDepth(11);
  heartImages.push(heart);
}

function removeHeartFromHUD() {
  if (heartImages.length > 0) heartImages.pop().destroy();
}

// ─── WORLD ────────────────────────────────────────────────────────────────────

function generateNonOverlappingPositions(
  minDistance,
  numObjects,
  areaWidth,
  areaHeight,
) {
  const positions = [];

  for (let i = 0; i < numObjects; i++) {
    let validPosition = false;
    let x, y;

    while (!validPosition) {
      x = Phaser.Math.Between(50, areaWidth - 50);
      y = Phaser.Math.Between(50, areaHeight - 50);
      validPosition = true;

      for (let pos of positions) {
        if (Phaser.Math.Distance.Between(x, y, pos.x, pos.y) < minDistance) {
          validPosition = false;
          break;
        }
      }
    }

    positions.push({ x, y });
  }

  return positions;
}

function createTrees(scene, treePositions) {
  const trees = scene.physics.add.group();

  treePositions.forEach((position) => {
    const tree = trees.create(position.x, position.y, "arbol").setInteractive();
    tree.setScale(TREE_SCALE);
    tree.setImmovable(true);
    tree.setOrigin(0.5, 1);
    setHitbox(tree, 0.22, 0.4, 0.38, 0.52);
    tree.clickCount = 0;

    tree.on("pointerdown", () => {
      if (!gameActive) return;
      if (
        Phaser.Math.Distance.Between(player.x, player.y, tree.x, tree.y) <=
        ATTACK_RANGE
      ) {
        handleTreeClick(scene, tree);
      }
    });
  });

  return trees;
}

function handleTreeClick(scene, tree) {
  tree.clickCount++;

  const shakeTween = scene.tweens.add({
    targets: tree,
    angle: { from: -10, to: 10 },
    duration: 100,
    yoyo: true,
    repeat: 3,
    onComplete: () => {
      tree.setAngle(0);
      if (tree.clickCount >= 3) {
        shakeTween.stop();
        tree.setTexture("tocon");
        tree.disableInteractive();
        addItemToInventory(scene, "maderaItem");

        scene.time.delayedCall(10000, () => {
          tree.setTexture("arbol");
          tree.setInteractive();
          tree.clickCount = 0;
        });
      }
    },
  });
}

function createRocks(scene, rockPositions) {
  const rocks = scene.physics.add.group();

  rockPositions.forEach((position) => {
    const rock = rocks
      .create(position.x, position.y, "rock")
      .setInteractive()
      .setScale(ROCK_SCALE);
    rock.setImmovable(true);
    rock.setOrigin(0.5, 1);
    setHitbox(rock, 0.65, 0.45, 0.18, 0.4);
    rock.clickCount = 0;

    rock.on("pointerdown", () => {
      if (!gameActive) return;
      if (
        Phaser.Math.Distance.Between(player.x, player.y, rock.x, rock.y) <=
        ATTACK_RANGE
      ) {
        handleResourceClick(scene, rock);
      }
    });
  });

  return rocks;
}

function createResources(scene, goldPositions, ironPositions) {
  const gold = scene.physics.add.group();
  const iron = scene.physics.add.group();

  goldPositions.forEach((position) => {
    const g = gold
      .create(position.x, position.y, "gold")
      .setInteractive()
      .setScale(RESOURCE_SCALE);
    g.setCollideWorldBounds(true).setImmovable(true).setOrigin(0.5, 1);
    setHitbox(g, 0.65, 0.45, 0.18, 0.4);
    g.clickCount = 0;
    g.on("pointerdown", () => {
      if (!gameActive) return;
      if (
        Phaser.Math.Distance.Between(player.x, player.y, g.x, g.y) <=
        ATTACK_RANGE
      ) {
        handleResourceClick(scene, g);
      }
    });
  });

  ironPositions.forEach((position) => {
    const ir = iron
      .create(position.x, position.y, "iron")
      .setInteractive()
      .setScale(RESOURCE_SCALE);
    ir.setCollideWorldBounds(true).setImmovable(true).setOrigin(0.5, 1);
    setHitbox(ir, 0.65, 0.45, 0.18, 0.4);
    ir.clickCount = 0;
    ir.on("pointerdown", () => {
      if (!gameActive) return;
      if (
        Phaser.Math.Distance.Between(player.x, player.y, ir.x, ir.y) <=
        ATTACK_RANGE
      ) {
        handleResourceClick(scene, ir);
      }
    });
  });

  return { gold, iron };
}

function handleResourceClick(scene, resource) {
  resource.clickCount++;

  const shakeTween = scene.tweens.add({
    targets: resource,
    angle: { from: -10, to: 10 },
    duration: 100,
    yoyo: true,
    repeat: 3,
    onComplete: () => {
      resource.setAngle(0);
      if (resource.clickCount >= 3) {
        shakeTween.stop();
        const drops = {
          gold: "oroItem",
          iron: "hierroItem",
          rock: "piedraItem",
        };
        const drop = drops[resource.texture.key];
        if (drop) addItemToInventory(scene, drop);
        resource.destroy();
      }
    },
  });
}

// ─── INVENTORY ────────────────────────────────────────────────────────────────

function addItemToInventory(scene, itemKey) {
  if (inventory[itemKey]) {
    inventory[itemKey].quantity++;
    inventory[itemKey].quantityText.setText(inventory[itemKey].quantity);
  } else {
    const emptySlot = inventorySlots.find((slot) => slot.isEmpty);
    if (!emptySlot) return;

    const isVisible = inventoryBackground.visible;

    const item = scene.add
      .image(emptySlot.x, emptySlot.y, itemKey)
      .setOrigin(0.5)
      .setInteractive()
      .setScale(0.7)
      .setDepth(20)
      .setVisible(isVisible);
    item.itemKey = itemKey;

    const quantityText = scene.add
      .text(emptySlot.x, emptySlot.y, "1", {
        fontSize: "10px",
        fill: "#ffffff",
      })
      .setOrigin(1, -0.6)
      .setDepth(21)
      .setVisible(isVisible);

    item.on("pointerdown", function (pointer) {
      if (pointer.buttons === 2 && item.itemKey === "carne") {
        consumeCarne(scene, itemKey);
      }
    });

    inventory[itemKey] = { item, quantity: 1, quantityText };
    emptySlot.item = item;
    emptySlot.isEmpty = false;
  }

  updateWinProgress();
  checkWinCondition(scene);
}

function consumeCarne(scene, itemKey) {
  if (lives >= 3) return;

  if (inventory[itemKey].quantity > 1) {
    inventory[itemKey].quantity--;
    inventory[itemKey].quantityText.setText(inventory[itemKey].quantity);
  } else {
    removeItemFromInventory(itemKey);
  }

  lives++;
  addHeartToHUD(scene);
}

function removeItemFromInventory(itemKey) {
  if (!inventory[itemKey]) return;
  const { item, quantityText } = inventory[itemKey];
  const slot = inventorySlots.find((s) => s.item === item);
  if (slot) {
    slot.item = null;
    slot.isEmpty = true;
  }
  item.destroy();
  quantityText.destroy();
  delete inventory[itemKey];
}

function getClosestSlot(x, y) {
  let closestSlot = null;
  let minDistance = Infinity;
  inventorySlots.forEach((slot) => {
    const d = Phaser.Math.Distance.Between(x, y, slot.x, slot.y);
    if (d < minDistance) {
      minDistance = d;
      closestSlot = slot;
    }
  });
  return closestSlot;
}

function createInventorySlots(scene) {
  const rows = 3,
    cols = 5;
  const startX =
    inventoryBackground.x -
    (cols / 2) * inventorySlotSize +
    inventorySlotSize / 2;
  const startY =
    inventoryBackground.y -
    (rows / 2) * inventorySlotSize +
    inventorySlotSize / 2;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = startX + col * inventorySlotSize;
      const y = startY + row * inventorySlotSize;

      const slot = scene.add.rectangle(
        x,
        y,
        inventorySlotSize - 4,
        inventorySlotSize - 4,
        0x000000,
        0.2,
      );
      slot.setStrokeStyle(1, 0xffffff).setVisible(false).setDepth(19);

      inventorySlots.push({
        x,
        y,
        item: null,
        isEmpty: true,
        slotRect: slot,
        col,
        row,
      });
    }
  }

  inventoryBackground.displayWidth = cols * inventorySlotSize + 10;
  inventoryBackground.displayHeight = rows * inventorySlotSize + 10;
}

function toggleInventoryVisibility(visible) {
  inventoryBackground.setVisible(visible);
  inventorySlots.forEach((slot) => {
    slot.slotRect.setVisible(visible);
    if (slot.item) {
      slot.item.setVisible(visible);
      inventory[slot.item.itemKey]?.quantityText.setVisible(visible);
    }
  });
}

// ─── END SCREENS ──────────────────────────────────────────────────────────────

function checkWinCondition(scene) {
  const m = inventory["maderaItem"]?.quantity || 0;
  const h = inventory["hierroItem"]?.quantity || 0;
  const o = inventory["oroItem"]?.quantity || 0;
  if (m >= WIN_MADERA && h >= WIN_HIERRO && o >= WIN_ORO) showWinScreen(scene);
}

function buildEndScreen(scene, opts) {
  if (!gameActive) return;
  gameActive = false;

  scene.input.keyboard.enabled = false;
  speed = 0;
  player.setVelocity(0);
  player.anims.stop();

  const camW = scene.cameras.main.width;
  const camH = scene.cameras.main.height;
  const cx = camW / 2,
    cy = camH / 2;

  scene.add
    .rectangle(cx, cy, camW, camH, 0x000000, 0.78)
    .setScrollFactor(0)
    .setDepth(30);

  scene.add
    .rectangle(cx, cy, 360, 290, opts.panelColor)
    .setStrokeStyle(3, opts.borderColor)
    .setScrollFactor(0)
    .setDepth(31);

  scene.add
    .text(cx, cy - 105, opts.title, {
      fontSize: "40px",
      fill: opts.titleColor,
      fontFamily: "Pixelify Sans",
      stroke: "#000000",
      strokeThickness: 5,
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(32);

  scene.add
    .text(cx, cy - 35, `Tiempo sobrevivido: ${survivalTime}s`, {
      fontSize: "16px",
      fill: "#ffffff",
      fontFamily: "Pixelify Sans",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(32);

  const m = inventory["maderaItem"]?.quantity || 0;
  const h = inventory["hierroItem"]?.quantity || 0;
  const o = inventory["oroItem"]?.quantity || 0;

  scene.add
    .text(cx, cy + 5, `Madera: ${m}   Hierro: ${h}   Oro: ${o}`, {
      fontSize: "14px",
      fill: "#aaaaaa",
      fontFamily: "Pixelify Sans",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(32);

  scene.add
    .text(cx, cy + 42, opts.subtitle, {
      fontSize: "13px",
      fill: opts.subtitleColor,
      fontFamily: "Pixelify Sans",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(32);

  const btn = scene.add
    .rectangle(cx, cy + 100, 190, 44, opts.btnColor)
    .setScrollFactor(0)
    .setDepth(32)
    .setInteractive();
  btn.on("pointerover", () => btn.setFillStyle(opts.btnHover));
  btn.on("pointerout", () => btn.setFillStyle(opts.btnColor));
  btn.on("pointerdown", () => {
    window.location.href = window.location.href;
  });

  scene.add
    .text(cx, cy + 100, opts.btnLabel, {
      fontSize: "16px",
      fill: "#000000",
      fontFamily: "Pixelify Sans",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(33);
}

function showGameOverScreen(scene) {
  buildEndScreen(scene, {
    panelColor: 0x1a0000,
    borderColor: 0xcc0000,
    title: "GAME OVER",
    titleColor: "#cc0000",
    subtitle: "El bosque te venció...",
    subtitleColor: "#ff6666",
    btnColor: 0xcc0000,
    btnHover: 0xff3333,
    btnLabel: "Intentar de nuevo",
  });
}

function showWinScreen(scene) {
  buildEndScreen(scene, {
    panelColor: 0x0d2b1a,
    borderColor: 0xf5c542,
    title: "GANASTE!",
    titleColor: "#f5c542",
    subtitle: "Conseguiste los recursos para sobrevivir!",
    subtitleColor: "#aaffaa",
    btnColor: 0xf5c542,
    btnHover: 0xffd700,
    btnLabel: "Jugar de nuevo",
  });
}

// ─── ANIMALS ──────────────────────────────────────────────────────────────────

function isWithinCameraView(x, y, camera) {
  const b = camera.worldView;
  return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
}

function generatePassiveAnimals(scene, numAnimals) {
  const animals = scene.physics.add.group();

  const types = [
    {
      key: "rabbit",
      anim: "rabbit_walk",
      frames: { start: 0, end: 3 },
      frameRate: 9,
      scale: 1.0,
    },
    {
      key: "gat",
      anim: "gat_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
      scale: 0.8,
    },
    {
      key: "pig",
      anim: "pig_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
      scale: 1.0,
    },
    {
      key: "chicken",
      anim: "chicken_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
      scale: 1.0,
    },
    {
      key: "cow",
      anim: "cow_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
      scale: 0.8,
    },
    {
      key: "sheep",
      anim: "sheep_walk",
      frames: { start: 0, end: 3 },
      frameRate: 8,
      scale: 0.8,
    },
  ];

  for (let i = 0; i < numAnimals; i++) {
    let x, y;
    do {
      x = Phaser.Math.Between(100, fondoX - 100);
      y = Phaser.Math.Between(100, fondoY - 100);
    } while (isWithinCameraView(x, y, scene.cameras.main));

    const type = types[Phaser.Math.Between(0, types.length - 1)];
    const animal = animals
      .create(x, y, type.key)
      .setInteractive()
      .setScale(type.scale * PASSIVE_ANIMAL_SCALE);
    animal.animalType = type.key;
    animal.health = 3;
    animal.walkAnim = type.anim;
    setHitbox(animal, 0.6, 0.7, 0.2, 0.2);

    animal.on("pointerdown", () => {
      if (!gameActive) return;
      if (
        Phaser.Math.Distance.Between(posX, posY, animal.x, animal.y) <=
        ATTACK_RANGE
      ) {
        dealDamageToAnimal(animal, scene);
      }
    });
  }

  return animals;
}

function moveAnimalRandomly(scene, animal) {
  if (!animal || animal.health <= 0 || !animal.anims) return;

  const stats = {
    rabbit: { anim: "rabbit_walk", mod: 0 },
    gat: { anim: "gat_walk", mod: 0 },
    pig: { anim: "pig_walk", mod: 50 },
    chicken: { anim: "chicken_walk", mod: 0 },
    cow: { anim: "cow_walk", mod: 50 },
    sheep: { anim: "sheep_walk", mod: 25 },
  };

  const info = stats[animal.animalType] || { anim: null, mod: 0 };
  const dir = Phaser.Utils.Array.GetRandom(["left", "right", "up", "down"]);
  let vx = 0,
    vy = 0;

  switch (dir) {
    case "left":
      vx = -(animalSpeed - info.mod);
      animal.flipX = true;
      break;
    case "right":
      vx = animalSpeed - info.mod;
      animal.flipX = false;
      break;
    case "up":
      vy = -(animalSpeed - info.mod);
      break;
    case "down":
      vy = animalSpeed - info.mod;
      break;
  }

  if (info.anim) animal.anims.play(info.anim);
  animal.setVelocity(vx, vy);
}

function createHostileAnimal(scene, x, y, type) {
  const cfgs = {
    wolf: {
      scale: 0.5,
      spd: hostilesSpeed,
      hp: 5,
      frames: { start: 0, end: 4 },
      fr: 6,
    },
    boar: {
      scale: 0.6,
      spd: hostilesSpeed,
      hp: 5,
      frames: { start: 0, end: 3 },
      fr: 6,
    },
    tiger: {
      scale: 0.6,
      spd: hostilesSpeed + 20,
      hp: 6,
      frames: { start: 0, end: 3 },
      fr: 6,
    },
  };

  const cfg = cfgs[type];
  const animKey = `${type}_walk`;
  const animal = scene.physics.add
    .sprite(x, y, type)
    .setInteractive()
    .setScale(cfg.scale * HOSTILE_SCALE);
  animal.health = cfg.hp;
  animal.speed = cfg.spd;
  animal.animKey = animKey;
  setHitbox(animal, 0.65, 0.7, 0.2, 0.18);

  animal.on("pointerdown", () => {
    if (!gameActive) return;
    if (
      Phaser.Math.Distance.Between(posX, posY, animal.x, animal.y) <=
      ATTACK_RANGE
    ) {
      dealDamageToAnimal(animal, scene);
    }
  });

  return animal;
}

function generateHostileAnimals(scene, numAnimals) {
  const animals = scene.physics.add.group();

  for (let i = 0; i < numAnimals; i++) {
    let x, y;
    do {
      x = Phaser.Math.Between(50, fondoX - 50);
      y = Phaser.Math.Between(50, fondoY - 50);
    } while (isWithinCameraView(x, y, scene.cameras.main));

    const type = Phaser.Math.RND.pick(["wolf", "boar", "tiger"]);
    const animal = createHostileAnimal(scene, x, y, type);
    animals.add(animal);
    scene.physics.add.overlap(
      player,
      animal,
      () => handleHostileAnimal(scene, animal),
      null,
      scene,
    );
  }

  return animals;
}

function moveHostileTowardsPlayer(scene, animal, spd, animKey) {
  if (!animal || !animal.body || !gameActive) return;

  const dist = Phaser.Math.Distance.Between(
    animal.x,
    animal.y,
    player.x,
    player.y,
  );
  if (dist < detectionRange) {
    const dx = player.x - animal.x;
    const dy = player.y - animal.y;
    const mag = Math.sqrt(dx * dx + dy * dy);
    animal.setVelocity((dx / mag) * spd, (dy / mag) * spd);
    animal.flipX = dx > 0;
    animal.anims.play(animKey, true);
  } else {
    animal.setVelocity(0);
  }
}

function handleHostileAnimal(scene, animal) {
  if (!gameActive || player.invulnerable || lives <= 0) return;

  lives--;
  removeHeartFromHUD();
  player.invulnerable = true;
  player.setTint(0xff0000);

  const materialKeys = ["maderaItem", "hierroItem", "oroItem", "piedraItem"];
  const availableKeys = materialKeys.filter(
    (key) => inventory[key]?.quantity > 0,
  );

  if (availableKeys.length > 0) {
    const lostKey = Phaser.Utils.Array.GetRandom(availableKeys);
    const maxLoss = Math.min(inventory[lostKey].quantity, 3);
    const lostAmount = Phaser.Math.Between(1, maxLoss);
    inventory[lostKey].quantity -= lostAmount;

    if (inventory[lostKey].quantity <= 0) {
      removeItemFromInventory(lostKey);
    } else {
      inventory[lostKey].quantityText.setText(inventory[lostKey].quantity);
    }

    updateWinProgress();
  }

  scene.time.delayedCall(1000, () => {
    player.invulnerable = false;
    player.clearTint();
  });

  if (lives === 0) {
    player.setTint(0xff0000);
    showGameOverScreen(scene);
  }
}

function dealDamageToAnimal(animal, scene) {
  if (!animal || animal.health <= 0) return;

  animal.health--;
  animal.setTint(0xff0000);
  scene.time.delayedCall(500, () => {
    if (animal) animal.clearTint();
  });

  if (animal.health === 0) {
    addItemToInventory(scene, "carne");
    animal.body.enable = false;
    animal.anims.stop();
    if (animal.parentContainer) animal.parentContainer.remove(animal);
    scene.time.delayedCall(50, () => {
      if (animal) animal.destroy();
    });
  }
}

// ─── CREATE ───────────────────────────────────────────────────────────────────

function create() {
  gameStarted = false;
  gameActive = false;
  this.game.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  background = this.add.tileSprite(
    fondoX / 2,
    fondoY / 2,
    fondoX,
    fondoY,
    "grass",
  );

  createPlayer(this);
  createAnimalAnimations(this);

  this.passiveAnimals = generatePassiveAnimals(this, numPassiveAnimals);
  this.hostileAnimals = generateHostileAnimals(this, numHostileAnimals);

  const rockPositions = generateNonOverlappingPositions(
    100,
    numRocks,
    fondoX,
    fondoY,
  );
  this.rocks = createRocks(this, rockPositions);
  this.physics.add.collider(player, this.rocks);

  const goldPositions = generateNonOverlappingPositions(
    100,
    numGold,
    fondoX,
    fondoY,
  );
  const ironPositions = generateNonOverlappingPositions(
    100,
    numIron,
    fondoX,
    fondoY,
  );
  const { gold, iron } = createResources(this, goldPositions, ironPositions);
  this.physics.add.collider(player, gold);
  this.physics.add.collider(player, iron);

  const treePositions = generateNonOverlappingPositions(
    100,
    numTrees,
    fondoX,
    fondoY,
  );
  this.trees = createTrees(this, treePositions);
  this.physics.add.collider(player, this.trees);

  cursors = this.input.keyboard.createCursorKeys();
  wasdKeys = this.input.keyboard.addKeys({
    up: Phaser.Input.Keyboard.KeyCodes.W,
    left: Phaser.Input.Keyboard.KeyCodes.A,
    down: Phaser.Input.Keyboard.KeyCodes.S,
    right: Phaser.Input.Keyboard.KeyCodes.D,
  });
  shift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

  this.cameras.main.startFollow(player);
  this.cameras.main.setZoom(1);
  this.cameras.main.setBounds(0, 0, fondoX, fondoY);
  this.physics.world.setBounds(0, 0, fondoX, fondoY);

  resizeGame(this.game);
  window.addEventListener("resize", () => resizeGame(this.game));

  createHUD(this);

  inventoryBackground = this.add
    .image(player.x, player.y, "inventory")
    .setVisible(false)
    .setDepth(18);
  createInventorySlots(this);

  this.passiveAnimals.children.iterate((animal) => {
    if (animal) moveAnimalRandomly(this, animal);
  });

  this.time.addEvent({
    delay: 1000,
    callback: () => {
      if (!gameActive) return;
      this.passiveAnimals.children.iterate((animal) => {
        if (animal) moveAnimalRandomly(this, animal);
      });
    },
    loop: true,
  });

  this.time.addEvent({
    delay: 120,
    callback: () => {
      if (!gameActive) return;
      this.hostileAnimals.children.iterate((animal) => {
        if (animal)
          moveHostileTowardsPlayer(this, animal, animal.speed, animal.animKey);
      });
    },
    loop: true,
  });

  this.input.keyboard.on("keydown-E", () => {
    inventoryVisible = !inventoryVisible;
    toggleInventoryVisibility(inventoryVisible);
  });

  const startMenu = document.getElementById("gameMenu");
  const controlsPanel = document.getElementById("controlsPanel");
  document.getElementById("startGameBtn")?.addEventListener("click", () => {
    if (startMenu) startMenu.classList.add("hidden");
    if (controlsPanel) controlsPanel.classList.remove("visible");
    gameStarted = true;
    gameActive = true;
  });
  document.getElementById("showControlsBtn")?.addEventListener("click", () => {
    if (controlsPanel) controlsPanel.classList.toggle("visible");
  });
  document.getElementById("closeControlsBtn")?.addEventListener("click", () => {
    if (controlsPanel) controlsPanel.classList.remove("visible");
  });

  overlay = this.add.rectangle(
    fondoX / 2,
    fondoY / 2,
    fondoX,
    fondoY,
    0x000000,
    0.000000001,
  );
  overlay.setDepth(5);

  this.time.addEvent({
    delay: 1000,
    callback: () => {
      if (!gameActive) return;
      survivalTime++;
      timeText.setText("Tiempo: " + survivalTime + "s");
    },
    loop: true,
  });
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────

function update() {
  if (!gameStarted || !gameActive) return;

  player.setVelocity(0);
  posX = player.x;
  posY = player.y;

  if (cursors.left.isDown || wasdKeys.left.isDown) {
    player.setVelocityX(-speed);
    player.flipX = false;
  } else if (cursors.right.isDown || wasdKeys.right.isDown) {
    player.setVelocityX(speed);
    player.flipX = true;
  }

  if (cursors.up.isDown || wasdKeys.up.isDown) {
    player.setVelocityY(-speed);
  } else if (cursors.down.isDown || wasdKeys.down.isDown) {
    player.setVelocityY(speed);
  }

  speed = shift.isDown ? 180 : 100;

  if (player.body.velocity.x !== 0 || player.body.velocity.y !== 0) {
    player.anims.play("bear_walk", true);
  } else {
    player.anims.play("bear_walk", false);
  }

  if (dayTime) {
    overlay.alpha = Phaser.Math.Clamp(
      overlay.alpha + dayNightTransitionSpeed,
      0.2,
      0.8,
    );
    if (overlay.alpha >= 0.8) dayTime = false;
  } else {
    overlay.alpha = Phaser.Math.Clamp(
      overlay.alpha - dayNightTransitionSpeed,
      0.2,
      0.8,
    );
    if (overlay.alpha <= 0.2) dayTime = true;
  }

  if (inventoryVisible) {
    inventoryBackground.setPosition(player.x, player.y);
    inventorySlots.forEach((slot) => {
      slot.slotRect.x = slot.x =
        inventoryBackground.x -
        inventorySlotSize * 2 +
        slot.col * inventorySlotSize;
      slot.slotRect.y = slot.y =
        inventoryBackground.y -
        inventorySlotSize +
        slot.row * inventorySlotSize;

      if (slot.item) {
        slot.item.x = slot.x;
        slot.item.y = slot.y;
        const key = slot.item.itemKey;
        if (inventory[key]) {
          inventory[key].quantityText.x = slot.x + inventorySlotSize / 2 - 10;
          inventory[key].quantityText.y = slot.y + inventorySlotSize / 2 - 20;
        }
      }
    });
  }
}
