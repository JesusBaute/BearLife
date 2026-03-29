# 🐻 Bearlife

Juego de supervivencia 2D desarrollado con Phaser 3.  
👉 **Jugar ahora:** https://bearlife.vercel.app

---

## 🎮 Descripción

**Bearlife** es un juego de supervivencia donde el jugador debe recolectar recursos, evitar enemigos y mantenerse con vida en un mundo abierto.

El objetivo es **sobrevivir sin morir**, gestionando la vida y los recursos mientras se explora el mapa.

---

- 🌍 Mundo abierto (5000x5000px)
- 🌲 Generación de recursos: árboles, piedra, hierro y oro
- 🐺 Animales pasivos y hostiles con IA
- 🎒 Sistema de inventario
- ❤️ Sistema de vida con daño y curación
- ⚔️ Sistema de combate básico
- 🌙 Ciclo dinámico día/noche
- 🏁 Condición de victoria y sistema de *game over*

---

## 🛠️ Stack

- **Phaser 3 (v3.55.2)** — motor del juego
- **JavaScript (vanilla)** — lógica completa
- **HTML + CSS** — estructura y estilos

---

## ⚙️ Sistemas principales

### 🌍 Mundo
- Mapa de gran escala generado proceduralmente
- Distribución de recursos con distancia mínima entre objetos
- Cámara dinámica que sigue al jugador

### 🐾 IA de animales
- Animales pasivos con movimiento aleatorio
- Animales hostiles que persiguen al jugador mediante vectores

### 🎮 Jugador
- Movimiento con físicas arcade
- Sistema de colisiones con entorno y enemigos

### 🎒 Inventario
- Sistema de slots
- Acumulación (*stack*) de ítems

### ❤️ Sistema de vida
- Daño al recibir ataques
- Curación mediante consumo de recursos (carne)
- Representación visual con corazones

### 🌙 Ciclo día/noche
- Implementado mediante overlay con cambio dinámico de opacidad

---

## 🔄 Game Loop (Phaser)

El juego sigue el ciclo clásico de Phaser:

- `preload` → carga de assets (imágenes, sprites, sonidos)
- `create` → inicialización del juego (escena, objetos, físicas)
- `update` → lógica que se ejecuta en cada frame

---

## 🧠 Decisiones técnicas

- Uso de **Phaser Arcade Physics** por su simplicidad y rendimiento en 2D
- Generación procedural para mejorar la rejugabilidad
- Uso de `setScrollFactor(0)` para mantener el HUD fijo
- Control del estado del juego mediante una flag global (`gameActive`)
- Centralización inicial de la lógica en `game.js` para facilitar aprendizaje y debugging

---

## ⚠️ Desafíos

- Aprender Phaser desde cero mientras se desarrollaba el proyecto
- Implementar lógica de videojuegos (input, físicas, update por frame)
- Manejo de múltiples entidades y colisiones
- Desarrollo de un sistema de inventario funcional sin librerías externas

---

## 👥 Desarrollo

- **Inicio:** 2 de octubre de 2024  
- **Finalización:** 24 de octubre de 2024 (retomado y finalizado posteriormente)

Proyecto desarrollado en equipo (2 personas).

### 🧑‍💻 Mi rol

- Diseño inicial del juego e ideas principales
- Generación del mapa y recursos (árboles, piedra, minerales)
- Sistema de recolección de materiales
- Implementación del inventario (UI + lógica)
- Sistema de vida, daño y curación
- Integración general de mecánicas

### 🤝 Trabajo en equipo

- Desarrollo conjunto de la base del proyecto (canvas, cámara, lógica inicial)
- Colaboración constante en el aprendizaje de Phaser
- División de tareas por sistemas del juego

---

## 📚 Aprendizajes

- Lógica de desarrollo de videojuegos
- Uso del ciclo de vida de Phaser (`preload`, `create`, `update`)
- Control de input (teclado → acciones)
- Generación procedural de elementos en el mapa
- Manejo de físicas y colisiones
- Desarrollo de sistemas como inventario y vida desde cero
- Trabajo en equipo con Git

---

## 🚧 Mejoras futuras

- Modularización del código (separar lógica en múltiples archivos)
- Mejoras en la inteligencia artificial de enemigos
- Sistema de guardado de progreso
- Optimización del rendimiento
- Mejoras visuales y de UI

---

## 📌 Contexto

Este fue nuestro **primer proyecto grand**, desarrollado mientras estudiabamos.

El proyecto fue inicialmente abandonado sin condición de victoria, y posteriormente retomado para finalizarlo y publicarlo.

---

## 🚀 Ejecutar localmente

```bash
git clone https://github.com/tu-usuario/bearlife.git
