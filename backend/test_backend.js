const http = require('http');

const data = JSON.stringify({
    lat: 26.5111,
    lon: 80.4111,
    battery: 8.8,
    debris_count: 42,
    mode: "INTEGRATION_TEST"
});

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/telemetry',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (error) => {
    console.error(error);
});

req.write(data);
req.end();
