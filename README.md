# KDS Festival

Sistema Kitchen Display System para festival de comida.
Servidor Node.js + Socket.io com persistência em arquivo JSON.

## Requisitos

- Node.js v16 ou superior (já instalado)
- Módulos em `L:\kds_modules\node_modules\` (express + socket.io já instalados)

## Como iniciar

Clique duas vezes em `C:\Users\lucan\iniciar_kds.bat`

Ou pelo terminal:

```
set NODE_PATH=L:\kds_modules\node_modules
cd L:\kds
node server.js
```

## Descobrir o IP local (Windows)

1. Pressione `Win + R`, digite `cmd`, Enter
2. Execute: `ipconfig`
3. Procure "Endereço IPv4" na seção "Adaptador Wi-Fi" ou "Hotspot"
4. Exemplo: `192.168.43.100`

## URLs de acesso

Substitua `SEU_IP` pelo endereço IPv4 encontrado acima.

| Dispositivo              | URL                                    |
|--------------------------|----------------------------------------|
| Celular do garçom        | `http://SEU_IP:3000/garcom.html`       |
| Tablet da cozinha (KDS)  | `http://SEU_IP:3000/tablet.html`       |
| Celular de acompanhamento| `http://SEU_IP:3000/relatorio.html`    |

## Persistência

Dados salvos automaticamente em `L:\kds\data\estado.json`.
Ao reiniciar o servidor, todos os pedidos ativos e contadores são restaurados.

## Configurações

- **Tempo de atraso** (padrão 8 minutos): edite a constante `LIMITE_ATRASO_SEG` em `public/tablet.html`

## Estrutura de arquivos

```
L:\kds\
├── server.js              # Servidor principal
├── data/
│   └── estado.json        # Persistência (criado automaticamente)
└── public/
    ├── garcom.html        # Tela do garçom — lançamento de pedidos
    ├── tablet.html        # Tela KDS — cozinha
    └── relatorio.html     # Tela de acompanhamento em tempo real
```
