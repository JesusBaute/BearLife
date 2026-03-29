document.addEventListener("DOMContentLoaded", function () {
  // Cambiar el logo según la estación aleatoriamente
  const images = [
    "./imagenes/bearlife_invierno.png",
    "./imagenes/bearlife_verano.png",
    "./imagenes/bearlife_primavera.png",
    "./imagenes/bearlife_otoño.png",
  ];

  const logoImg = document.getElementById("logo-img");
  let randomAnterior;
  let randomActual = 1;

  logoImg.src = images[randomActual];
  logoImg.classList.add("show");

  function changeLogo() {
    randomAnterior = randomActual;
    randomActual = Math.floor(Math.random() * images.length);

    if (randomAnterior !== randomActual) {
      logoImg.classList.remove("show");
      setTimeout(() => {
        logoImg.src = images[randomActual];
        logoImg.classList.add("show");
      }, 1000);
    }
  }

  setInterval(changeLogo, 5000);
});
