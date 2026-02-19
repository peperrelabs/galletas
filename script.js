const SHEET_ID = "15JKmXiSj1zsqE6jzXg0s5Rz8ZmXH14ssBbgk1gr0wIg";
const URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json`;

function normalizarImagen(url) {
    if (!url) return "";

    if (url.startsWith("img/")) return url;

    if (url.includes("uc?export=view&id=")) return url;

    const match = url.match(/\/d\/([^\/]+)/);
    if (match && match[1]) {
        return `https://drive.google.com/uc?export=view&id=${match[1]}`;
    }

    const match2 = url.match(/id=([^&]+)/);
    if (match2 && match2[1]) {
        return `https://drive.google.com/uc?export=view&id=${match2[1]}`;
    }

    return url;
}

fetch(URL)
    .then(res => res.text())
    .then(data => {
        const json = JSON.parse(data.substring(47).slice(0, -2));
        const rows = json.table.rows;

        const container = document.getElementById("grid-menu");

        const galletas = rows.map(r => ({
            id: r.c[0]?.v,
            nombre: r.c[1]?.v,
            descripcion: r.c[2]?.v,
            imagen: r.c[3]?.v,
            precio: r.c[4]?.v,
            activo: r.c[5]?.v,
            orden: r.c[6]?.v
        }))
            .filter(g => g.activo === true)
            .sort((a, b) => a.orden - b.orden);

        galletas.forEach(g => {
            container.innerHTML += `
        <div class="card">
            <div class="card-img">
                <img src="${normalizarImagen(g.imagen)}" alt="Cookie">
            </div>
            <div class="card-body">
                <h3>${g.nombre}</h3>
                <p>${g.descripcion}</p>
                <div class="price-row">
                    <span class="unit-price">${Number(g.precio).toFixed(2)}€</span>
                    <button class="btn-add" onclick="addToCart('${g.nombre}', ${Number(g.precio).toFixed(2)})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
      `;
        });
    });



let cart = [];
const phoneNumber = "34659138516";
const PACK_PRICES = { 24: 30.00, 12: 16.00, 6: 8.00, 3: 4.50 };

function toggleCart(event) {
    event.stopPropagation();
    document.getElementById('cart-panel').classList.toggle('active');
}

// Cerrar panel si se hace click fuera
window.onclick = function () {
    document.getElementById('cart-panel').classList.remove('active');
}

function clearCart(event) {
    event.stopPropagation();
    cart = [];
    updateCartUI();
}

function addToCart(productName, price) {
    cart.push({ name: productName, price: price });
    // Mostrar el panel brevemente al añadir
    const panel = document.getElementById('cart-panel');
    panel.classList.add('active');
    updateCartUI();
}

function calculateOptimizedTotal(items) {
    let count = items.length;
    let totalPrice = 0;
    let breakdown = [];
    let remainingItems = [...items].sort((a, b) => a.price - b.price);

    const packs = [24, 12, 6, 3];
    packs.forEach(size => {
        if (count >= size) {
            const numPacks = Math.floor(count / size);
            totalPrice += numPacks * PACK_PRICES[size];
            count -= numPacks * size;
            breakdown.push(`${numPacks} Pack(${size})`);
            remainingItems.splice(0, numPacks * size);
        }
    });

    if (count > 0) {
        const loosePrice = remainingItems.slice(0, count).reduce((sum, item) => sum + item.price, 0);
        totalPrice += loosePrice;
        breakdown.push(`${count} suelta(s)`);
    }

    return { total: totalPrice, text: breakdown.join(" + ") };
}

function updateCartUI() {
    const countBadge = document.getElementById('cart-count-badge');
    const listContainer = document.getElementById('cart-items-list');
    const totalDisplay = document.getElementById('cart-total-price');
    const offerDisplay = document.getElementById('applied-offer-text');

    countBadge.innerText = cart.length;

    if (cart.length === 0) {
        listContainer.innerHTML = '<p style="font-size: 0.8rem; opacity: 0.6;">No has elegido galletas aún...</p>';
        totalDisplay.innerText = "0.00€";
        offerDisplay.innerText = "";
        return;
    }

    // Agrupar por nombre para el resumen
    const summary = {};
    cart.forEach(item => summary[item.name] = (summary[item.name] || 0) + 1);

    listContainer.innerHTML = "";
    for (const [name, qty] of Object.entries(summary)) {
        listContainer.innerHTML += `
                    <div class="cart-summary-item">
                        <span>${name}</span>
                        <span>x${qty}</span>
                    </div>`;
    }

    const optimized = calculateOptimizedTotal(cart);
    totalDisplay.innerText = optimized.total.toFixed(2) + "€";
    offerDisplay.innerText = "Oferta: " + optimized.text;
}

function checkoutWhatsApp() {
    if (cart.length === 0) return;

    const flavorSummary = {};
    cart.forEach(item => flavorSummary[item.name] = (flavorSummary[item.name] || 0) + 1);
    const optimized = calculateOptimizedTotal(cart);

    let message = "Hola, deseo realizar el siguiente pedido:\n\n";
    for (const [name, qty] of Object.entries(flavorSummary)) {
        message += `- ${qty} x ${name}\n`;
    }

    message += `\nTotal unidades: ${cart.length}\n`;
    message += `Oferta aplicada: ${optimized.text}\n`;
    message += `TOTAL: ${optimized.total.toFixed(2)} EUROS\n\n`;
    message += "Espero su respuesta para confirmar pedido.";

    window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`, '_blank');
}