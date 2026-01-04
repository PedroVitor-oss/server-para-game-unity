// server.js - Node.js com ws library
const WebSocket = require('ws');
const http = require('http');
const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;



// Criar servidor HTTP
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

app.get('/', (req, res) => {
    res.send('Servidor WebSocket online 🚀');
});

// No seu Node.js (exemplo)
app.get('/status', (req, res) => {
    res.status(200).json({ status: 'online', timestamp: Date.now() });
});

//dados
let player;
let players = [];

wss.on('connection', (ws) => {
    ws.player = { position: [0, 0, 0], id: CreateID() };
    console.log('Cliente conectado (Node.js)', ws.player.id);

    players.push(ws.player);

    ws.send(JSON.stringify({
        event: "dataPlayer",
        players: players,
        id: ws.player.id
    }));

    //novo conexão avisar amigos
    wss.clients.forEach(function each(client) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
                event:"newPlayerConnected",
                player: ws.player
            }));
        }
    });



    // ws.send(`Servidor Node.js recebeu: ${message}`);
    // ws.on("newPosition",(data)=>{
    //     console.log("Nova posição recebida:", data);
    // })
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString());
            // console.log('/nDados recebidos do C#:');
            // console.log('Evento:', data.event);
            // console.log('Timestamp:', data.timestamp);
            // console.log('Fonte:', data.source);
            // console.log('Dados:', JSON.stringify(data.data, null, 2));

            // Processar diferentes tipos de eventos
            switch (data.event) {
                case 'newPosition':
                    // console.log(data.data);
                    //atulaizar na lista de jogadores
                    players.forEach((p) => {
                        if(p.id === ws.player.id){
                            p.position = data.data.position;
                        }
                    });
                    // console.log("Nova posição recebida:", data.data.position);
                    //passar a nova posição para todos os players
                    wss.clients.forEach(function each(client) {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({
                                event: "playerMoved",
                                id: ws.player.id,
                                position: data.data.position

                            }));
                        }
                    });
                    break;

                default:
                    console.log('Evento desconhecido:', data.event);
                    break;
            }
        } catch (error) {
            console.error('Erro ao parsear JSON:', error);
            ws.send('ERROR: Invalid JSON format');
        }
    });

    wss.emit('new_player', "new player conectado");

    ws.on('close', () => {
        console.log('Cliente desconectado', ws.player.id);
        //remover player os players
        players = players.filter(p => p.id !== ws.player.id);
        wss.clients.forEach(function each(client) {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({
                    event: "playerDisconnected",
                    id: ws.player.id
                }));
            }
        });
    });
});

server.listen(PORT, () => {
    console.log('Servidor Node.js WebSocket rodando na porta '+PORT);
});

function CreateID() {
    return '_' + Math.random().toString(36).substr(2, 9);
}