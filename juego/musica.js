document.addEventListener('DOMContentLoaded', function () {
    const audio = document.getElementById('audio');
    const volumeControl = document.getElementById('volumeControl');
    const soundIcon = document.getElementById('soundIcon');

    const pistas = [
        '/juego/img/cancion.mp3',
        '/juego/img/cancion2.mp3',
        '/juego/img/cancion3.mp3'
    ];

    let pistaActual = Math.floor(Math.random() * pistas.length);
    audio.volume = 0.5;
    audio.pause();

    volumeControl.addEventListener('input', function () {
        audio.volume = this.value / 100;
    });

    soundIcon.addEventListener('click', function () {
        if (audio.paused) {
            audio.play();
            soundIcon.src = '/juego/img/sonido si.png';
        } else {
            audio.pause();
            soundIcon.src = '/juego/img/sonido no.png';
        }
    });

    function cambiarPista() {
        audio.src = pistas[pistaActual];
        audio.load();
        audio.play();
        pistaActual = (pistaActual + 1) % pistas.length;
    }

    audio.addEventListener('ended', function () {
        audio.pause();
        setTimeout(cambiarPista, 1000);
    });

    cambiarPista();
});

window.onload = function () {
    document.getElementById('juego').focus();
};
