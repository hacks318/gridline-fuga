# GRIDLINE FUGA — Perseguição 3D na Estrada

Jogo de corrida/fuga **3D para celular** (funciona no navegador do celular ou do computador): você dirige numa reta de duas faixas, desvia de carros e caminhões que vêm nas duas pistas, usa o nitro e foge da polícia que vem atrás.

## Como jogar

- **Celular:** botões ◀ ▶ para mudar de faixa, **FREIO** e **NITRO** na tela. O velocímetro, o nitro, a vida do carro e a distância da fase ficam no HUD.
- **Computador:** setas ou **A/D** para dirigir, **S/seta para baixo** = freio, **Espaço** = nitro, **Esc/P** = pausar.
- O **retrovisor** no topo mostra a polícia atrás de você. Se ela encostar e ficar perto tempo demais, você é preso. Bandeira: **"QUASE!"** = ultrapassagem perigosa que paga bônus e recarrega o nitro.
- 3 batidas (a blindagem do carro reduz o dano) e o carro vira sucata.

## Conteúdo

- **30 carros 3D** — você começa com o **Mitsubishi Lancer Evo X** grátis e pode comprar até a **Ferrari SF90 Stradale** (a mais cara, R$ 520.000). Skyline R34/r35, Supras, RX-7/RX-8, Civic Type R, NSX, Camaro, Corvette, Chargers/Challengers, Mustang, Ford GT, BMW M3/M5, AMG GT, R8, Porsches, Lamborghinis, McLarens, Bugattis, Koenigsegg Agera... Arraste com o dedo para girar o carro 3D na loja e na garagem.
- **10 fases** com 1, 2, 3, 4, 5, 6, 8, 8, 9 e 10 policiais. Cada fase concluída **libera um carro novo de graça** (Skyline na 1 até o Camaro na 10) e destrava a próxima.
- **3 mundos:** LITORAL NORTE (×1,0 de dinheiro), DESERTO RUBRO (×1,2, mais caminhões) e NEON DISTRICT (×1,45, trânsito pesado). O cenário muda na hora no menu.
- **Dinheiro** ganho nas fases e nas ultrapassagens para comprar carros e upgrades.
- **Garagem:** upgrades de motor, turbo, pneus e nitro (5 níveis cada); **customização** de cor da lataria, rodas, aerofólio e **neon embaixo do carro**; **trocar/misturar peças** entre os seus carros (a peça de cada carro dá bônus de velocidade, aceleração, curva ou blindagem ao carro que a receber).
- **Caminhões 3D** (baú e carreta) e carros de trânsito nas duas faixas, viaturas com giroflex piscando e sirene.
- Progresso salvo automaticamente no aparelho. **PWA instalável**: funciona offline depois do primeiro carregamento.

## Rodar / baixar

```bash
npm install
npm run dev      # desenvolvimento (http://localhost:5173)
npm run build    # gera a pasta dist/ pronta para publicar
```

O arquivo **`download/gridline-fuga-3d.zip`** (e a cópia em `dist/gridline-fuga-3d.zip`) contém o jogo completo pronto para baixar: extraia, sirva a pasta com qualquer servidor estático (ex.: `npx serve .` ou hospede em qualquer site) e abra no celular. No navegador do celular dá para usar **"Adicionar à tela inicial"** para instalar como app.

**Site de download (GitHub Pages):** https://hacks318.github.io/gridline-fuga/site/ · **Jogar online:** https://hacks318.github.io/gridline-fuga/

Tecnologia: Vite + Three.js. Os carros do jogador, o trânsito, a polícia e os caminhões usam **modelos 3D GLB baixados de sites de modelagem** (pasta `public/models/`): Kenney Car Kit (CC0 — kenney.nl: sedã, táxi, van, SUV, polícia, caminhões e carros de corrida) e Poly Pizza (poly.pizza, CC0/CC-BY: Nissan GT-R, Mazda RX-7, Chevrolet Camaro, Dodge Charger, Dodge Challenger e Ferrari). A pintura da garagem é aplicada sobre a lataria desses modelos; se um arquivo GLB falhar ao carregar, o jogo usa modelos procedurais equivalentes como reserva. Cenários (litoral, deserto e neon) são gerados no código.
