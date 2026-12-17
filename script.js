const statusEl = document.getElementById('status');
const vrBtn = document.getElementById('vrBtn');
const motionBtn = document.getElementById('motionBtn');
const eyes = [...document.querySelectorAll('.eye')];

let yaw = 0;
let pitch = 0;
let stream = null;
let hands = null;
let cameraLoop = null;

function say(message) {
  statusEl.textContent = message;
}

function drawPose() {
  const y = Math.max(-18, Math.min(18, yaw));
  const p = Math.max(-12, Math.min(12, pitch));
  eyes.forEach((eye, i) => {
    const shift = i === 0 ? -1 : 1;
    eye.querySelector('.scene').style.transform =
      `rotateY(${-y + shift * 2}deg) rotateX(${p}deg)`;
  });
}

vrBtn.addEventListener('click', async () => {
  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    if (screen.orientation?.lock) {
      try { await screen.orientation.lock('landscape'); } catch (error) {}
    }
    say('Modo VR ativado. Para sair, use o botão de voltar ou saia da tela cheia.');
  } catch (error) {
    say('Não foi possível ativar tela cheia. Você ainda pode usar a demonstração.');
  }
});

motionBtn.addEventListener('click', async () => {
  try {
    if (typeof DeviceOrientationEvent === 'undefined') {
      say('Este navegador não disponibiliza sensores de orientação.');
      return;
    }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const result = await DeviceOrientationEvent.requestPermission();
      if (result !== 'granted') {
        say('Permissão dos sensores não concedida.');
        return;
      }
    }
    window.addEventListener('deviceorientation', (event) => {
      if (event.beta == null || event.gamma == null) return;
      yaw = event.gamma;
      pitch = event.beta - 45;
      drawPose();
    });
    motionBtn.textContent = 'Movimento ativado';
    say('Sensores ativados. Mova o celular devagar para testar.');
  } catch (error) {
    say('Não foi possível ativar os sensores. Confira as permissões do navegador.');
  }
});

document.getElementById('camBtn').addEventListener('click', startCamera);
document.getElementById('stopBtn').addEventListener('click', stopCamera);

async function startCamera() {
  const video = document.getElementById('cam');
  const area = document.getElementById('cameraArea');

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Câmera indisponível. Abra o site por HTTPS.');
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 640 },
        height: { ideal: 480 }
      }
    });

    video.srcObject = stream;
    area.style.display = 'block';
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('camBtn').disabled = true;
    document.getElementById('handStatus').textContent =
      'Câmera ligada. Carregando reconhecimento de mãos…';
    await video.play();
    await loadHandTracking();
  } catch (error) {
    say('Não consegui abrir a câmera. Use HTTPS e permita o acesso à câmera no Chrome.');
  }
}

async function loadHandTracking() {
  const info = document.getElementById('handStatus');

  try {
    if (!window.Hands || !window.Camera) {
      throw new Error('Biblioteca de reconhecimento não carregada.');
    }

    hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.55,
      minTrackingConfidence: 0.5
    });

    hands.onResults((results) => {
      const canvas = document.getElementById('handCanvas');
      const context = canvas.getContext('2d');
      canvas.width = results.image.width;
      canvas.height = results.image.height;
      context.clearRect(0, 0, canvas.width, canvas.height);

      if (results.multiHandLandmarks?.length) {
        const landmarks = results.multiHandLandmarks[0];
        drawConnectors(context, landmarks, HAND_CONNECTIONS,
          { color: '#54e7ff', lineWidth: 4 });
        drawLandmarks(context, landmarks,
          { color: '#ffffff', lineWidth: 1, radius: 3 });
        const indexUp = landmarks[8].y < landmarks[6].y;
        info.textContent = indexUp
          ? 'Mão detectada: indicador levantado.'
          : 'Mão detectada! Mexa os dedos para testar.';
      } else {
        info.textContent = 'Mostre uma mão para a câmera.';
      }
    });

    const video = document.getElementById('cam');
    cameraLoop = new Camera(video, {
      onFrame: async () => {
        if (hands) await hands.send({ image: video });
      },
      width: 640,
      height: 480
    });
    await cameraLoop.start();
  } catch (error) {
    info.textContent =
      'O reconhecimento de mãos não carregou. Confira a internet e recarregue a página.';
  }
}

function stopCamera() {
  if (cameraLoop) {
    try { cameraLoop.stop(); } catch (error) {}
    cameraLoop = null;
  }
  if (hands) {
    try { hands.close(); } catch (error) {}
    hands = null;
  }
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  document.getElementById('cam').srcObject = null;
  document.getElementById('cameraArea').style.display = 'none';
  document.getElementById('camBtn').disabled = false;
  document.getElementById('stopBtn').disabled = true;
  say('Câmera desligada.');
}
