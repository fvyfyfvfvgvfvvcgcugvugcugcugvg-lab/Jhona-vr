# JHONA VR

Projeto web experimental de realidade virtual para navegador Android.

## Arquivos
- `index.html`: estrutura e carregamento dos recursos.
- `style.css`: aparência e layout.
- `script.js`: sensores, câmera e reconhecimento de mãos.

## Como publicar no GitHub Pages
1. Crie um repositório chamado `jhona-vr`.
2. Envie os quatro arquivos para a raiz do repositório.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**.
5. Selecione a branch `main` e a pasta `/ (root)`, depois salve.

O site precisa ser servido por HTTPS para acessar câmera e sensores compatíveis.
O giroscópio pode não existir em todos os celulares. O rastreamento de mãos
usa MediaPipe carregado de uma CDN e depende de conexão com a internet.
