// Resolves API base when the static UI is served from another port (e.g. Live Server :5500)
// while Express runs the API on :5000.
(function () {
    const { port, origin, hostname, protocol } = window.location;
    let base;
    if (port === '5000') {
        base = origin + '/api';
    } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
        base = `${protocol}//${hostname}:5000/api`;
    } else {
        base = origin + '/api';
    }
    window.API_BASE = base;
})();
