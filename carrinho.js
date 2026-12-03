"use strict";

const apiUrl = "api/produtos.php";
const storageKey = "technova-cart";
const currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

function readCart() {
    try {
        return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch (error) {
        console.error("Não foi possível ler o carrinho.", error);
        showNotice("Não foi possível carregar o carrinho salvo.");
        return {};
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(cart));
        updateCartCount(cart);
        return true;
    } catch (error) {
        console.error("Não foi possível salvar o carrinho.", error);
        showNotice("Não foi possível salvar o carrinho neste navegador.");
        return false;
    }
}

function showNotice(message) {
    const notice = document.getElementById("cart-notice");
    if (notice) {
        notice.textContent = message;
    }
}

function updateCartCount(cart) {
    const count = Object.values(cart).reduce((total, quantity) => total + Number(quantity), 0);
    document.querySelectorAll("[data-cart-count]").forEach((element) => {
        element.textContent = String(count);
    });
}

function syncCartWithProducts(products) {
    const savedCart = readCart();
    const validCart = {};

    for (const product of products) {
        const quantity = Number(savedCart[product.id]);
        if (Number.isSafeInteger(quantity) && quantity > 0 && quantity <= Number(product.stock)) {
            validCart[product.id] = quantity;
        }
    }

    if (JSON.stringify(savedCart) !== JSON.stringify(validCart)) {
        saveCart(validCart);
    }

    return validCart;
}

async function getProducts() {
    const response = await fetch(apiUrl);
    const text = await response.text();
    let products;

    try {
        products = JSON.parse(text);
    } catch {
        if (text.trimStart().startsWith("<?php")) {
            throw new Error("O Live Server não executa PHP. No VS Code, rode a tarefa 'Iniciar site com PHP' e abra http://127.0.0.1:8000/produtos.html.");
        }
        throw new Error("Resposta inválida do servidor. Confira se a API api/produtos.php está acessível.");
    }

    if (!response.ok) {
        throw new Error(products.error || "Não foi possível carregar os produtos.");
    }

    return products;
}

function addToCart(product, quantity) {
    const cart = readCart();
    const alreadyInCart = Number(cart[product.id]) || 0;
    const stock = Number(product.stock);

    if (alreadyInCart + quantity > stock) {
        showNotice(`Estoque insuficiente. Restam ${Math.max(0, stock - alreadyInCart)} unidade(s).`);
        return false;
    }

    cart[product.id] = alreadyInCart + quantity;
    if (saveCart(cart)) {
        showNotice(`${product.name} foi adicionado ao carrinho.`);
        return true;
    }
    return false;
}

function makeProductCard(product) {
    const item = document.createElement("li");
    const card = document.createElement("article");
    card.className = "product-card";

    const imageLink = document.createElement("a");
    imageLink.className = "product-detail-link";
    imageLink.href = `produto.html?id=${encodeURIComponent(product.id)}`;

    const figure = document.createElement("figure");
    figure.className = "product-photo";
    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.name;
    image.loading = "lazy";
    image.decoding = "async";
    figure.append(image);
    imageLink.append(figure);

    const info = document.createElement("div");
    info.className = "product-info";
    const title = document.createElement("h3");
    const titleLink = document.createElement("a");
    titleLink.className = "product-detail-link";
    titleLink.href = imageLink.href;
    titleLink.textContent = product.name;
    title.append(titleLink);

    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = product.description;

    const actions = document.createElement("div");
    actions.className = "product-actions";
    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = currency.format(Number(product.price));

    const button = document.createElement("button");
    button.className = "buy-button";
    button.type = "button";
    button.textContent = "Adicionar ao carrinho";
    button.disabled = Number(product.stock) < 1;
    button.addEventListener("click", () => addToCart(product, 1));

    actions.append(price, button);
    info.append(title, description, actions);
    card.append(imageLink, info);
    item.append(card);
    return item;
}

function showProducts(products) {
    const list = document.getElementById("product-list");
    list.replaceChildren();

    for (const product of products) {
        list.append(makeProductCard(product));
    }
}

function showProductError(message) {
    const errorElement = document.getElementById("catalog-error");
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.hidden = false;
    } else {
        showNotice(message);
    }
}

function renderRelatedProducts(product, products) {
    const section = document.getElementById("related-products");
    const list = document.getElementById("related-list");
    const related = products
        .filter((item) => item.id !== product.id && item.category === product.category)
        .concat(products.filter((item) => item.id !== product.id && item.category !== product.category))
        .slice(0, 2);

    list.replaceChildren();
    for (const item of related) {
        const listItem = document.createElement("li");
        const link = document.createElement("a");
        link.className = "related-card";
        link.href = `produto.html?id=${encodeURIComponent(item.id)}`;

        const image = document.createElement("img");
        image.src = item.image;
        image.alt = item.name;
        image.loading = "lazy";
        image.decoding = "async";

        const info = document.createElement("span");
        info.className = "related-card-info";
        const name = document.createElement("span");
        name.className = "related-card-name";
        name.textContent = item.name;
        const price = document.createElement("span");
        price.className = "related-card-price";
        price.textContent = currency.format(Number(item.price));

        info.append(name, price);
        link.append(image, info);
        listItem.append(link);
        list.append(listItem);
    }

    section.hidden = related.length === 0;
}

function showProductDetails(products) {
    const productId = new URLSearchParams(window.location.search).get("id");
    const product = products.find((item) => item.id === productId);
    const detail = document.getElementById("product-detail");
    const notFound = document.getElementById("product-not-found");
    const backLink = document.getElementById("back-to-products");

    if (!product) {
        notFound.hidden = false;
        return;
    }

    document.title = `${product.name} - TechNova`;
    document.getElementById("product-name").textContent = product.name;
    document.getElementById("product-description").textContent = product.description;
    document.getElementById("product-price").textContent = currency.format(Number(product.price));

    const image = document.getElementById("product-image");
    image.src = product.image;
    image.alt = product.name;

    const quantityValue = document.getElementById("quantity-value");
    const decrease = document.getElementById("quantity-decrease");
    const increase = document.getElementById("quantity-increase");
    const addButton = document.getElementById("add-product");
    const stockNote = document.getElementById("product-stock");
    let quantity = 1;

    function updateQuantity() {
        const cart = readCart();
        const available = Math.max(0, Number(product.stock) - (Number(cart[product.id]) || 0));
        quantity = Math.min(quantity, Math.max(1, available));
        quantityValue.textContent = String(quantity);
        decrease.disabled = quantity <= 1;
        increase.disabled = quantity >= available;
        addButton.disabled = available === 0;
        stockNote.textContent = `Estoque: ${available} unidade(s) disponível(is).`;
    }

    decrease.addEventListener("click", () => {
        quantity = Math.max(1, quantity - 1);
        updateQuantity();
    });
    increase.addEventListener("click", () => {
        quantity += 1;
        updateQuantity();
    });
    addButton.addEventListener("click", () => {
        if (addToCart(product, quantity)) {
            quantity = 1;
            updateQuantity();
        }
    });

    renderRelatedProducts(product, products);
    detail.hidden = false;
    backLink.hidden = false;
    updateQuantity();
}

function renderCart(products, cart) {
    const list = document.getElementById("cart-items");
    const emptyState = document.getElementById("cart-empty");
    const content = document.getElementById("cart-content");
    const totalElement = document.getElementById("cart-total");
    const productById = Object.fromEntries(products.map((product) => [product.id, product]));
    const entries = Object.entries(cart).filter(([id, quantity]) =>
        productById[id] && Number(quantity) > 0
    );

    list.replaceChildren();
    emptyState.hidden = entries.length > 0;
    content.hidden = entries.length === 0;
    let total = 0;

    for (const [id, quantityValue] of entries) {
        const product = productById[id];
        const quantity = Number(quantityValue);
        const subtotal = Number(product.price) * quantity;
        total += subtotal;

        const item = document.createElement("li");
        item.className = "cart-item";
        const image = document.createElement("img");
        image.src = product.image;
        image.alt = "";
        image.loading = "lazy";

        const info = document.createElement("div");
        info.className = "cart-item-info";
        const name = document.createElement("h3");
        name.textContent = product.name;
        const price = document.createElement("p");
        price.textContent = `${currency.format(Number(product.price))} cada`;
        const lineTotal = document.createElement("p");
        lineTotal.className = "cart-item-subtotal";
        lineTotal.textContent = `Subtotal: ${currency.format(subtotal)}`;
        info.append(name, price, lineTotal);

        const actions = document.createElement("div");
        actions.className = "cart-item-actions";
        actions.append(makeCartButton("−", "decrease", id, `Diminuir quantidade de ${product.name}`));
        const value = document.createElement("span");
        value.className = "quantity-value";
        value.textContent = String(quantity);
        actions.append(value);
        actions.append(makeCartButton("+", "increase", id, `Aumentar quantidade de ${product.name}`));
        actions.append(makeCartButton("Remover", "remove", id, `Remover ${product.name} do carrinho`));

        item.append(image, info, actions);
        list.append(item);
    }

    totalElement.textContent = currency.format(total);
}

function makeCartButton(text, action, id, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action === "remove" ? "remove-button" : "quantity-button";
    button.dataset.action = action;
    button.dataset.id = id;
    button.textContent = text;
    button.setAttribute("aria-label", label);
    return button;
}

function renderPayment(products, cart) {
    const list = document.getElementById("payment-items");
    const emptyState = document.getElementById("payment-empty");
    const content = document.getElementById("payment-content");
    const productById = Object.fromEntries(products.map((product) => [product.id, product]));
    const entries = Object.entries(cart).filter(([id, quantity]) =>
        productById[id] && Number(quantity) > 0
    );

    emptyState.hidden = entries.length > 0;
    content.hidden = entries.length === 0;
    list.replaceChildren();
    let total = 0;

    for (const [id, quantityValue] of entries) {
        const product = productById[id];
        const quantity = Number(quantityValue);
        const subtotal = Number(product.price) * quantity;
        total += subtotal;

        const item = document.createElement("li");
        item.textContent = `${product.name} — ${quantity} × ${currency.format(Number(product.price))} = ${currency.format(subtotal)}`;
        list.append(item);
    }

    document.getElementById("payment-total").textContent = currency.format(total);
    return total;
}

async function startPage() {
    let cart = readCart();
    updateCartCount(cart);
    const page = document.body.dataset.page;

    if (!["products", "product", "cart", "payment"].includes(page)) {
        return;
    }

    try {
        const products = await getProducts();
        cart = syncCartWithProducts(products);

        if (page === "products") {
            showProducts(products);
        } else if (page === "product") {
            showProductDetails(products);
        } else if (page === "cart") {
            renderCart(products, cart);
            document.addEventListener("click", (event) => {
                if (!(event.target instanceof Element)) {
                    return;
                }

                const button = event.target.closest("[data-action]");
                if (!button) {
                    return;
                }

                const currentCart = readCart();
                const id = button.dataset.id;
                const product = products.find((item) => item.id === id);
                if (!product) {
                    return;
                }

                if (button.dataset.action === "increase" && Number(currentCart[id]) < Number(product.stock)) {
                    currentCart[id] = Number(currentCart[id]) + 1;
                } else if (button.dataset.action === "decrease") {
                    currentCart[id] = Number(currentCart[id]) - 1;
                    if (currentCart[id] <= 0) {
                        delete currentCart[id];
                    }
                } else if (button.dataset.action === "remove") {
                    delete currentCart[id];
                } else {
                    return;
                }

                if (saveCart(currentCart)) {
                    renderCart(products, currentCart);
                    showNotice("Carrinho atualizado.");
                }
            });

            document.getElementById("clear-cart").addEventListener("click", () => {
                if (saveCart({})) {
                    renderCart(products, {});
                    showNotice("Carrinho esvaziado.");
                }
            });
        } else if (page === "payment") {
            const total = renderPayment(products, cart);
            const form = document.getElementById("payment-form");
            form.addEventListener("submit", (event) => {
                event.preventDefault();
                const method = form.querySelector('input[name="payment-method"]:checked');
                const result = document.getElementById("payment-result");

                if (!saveCart({})) {
                    result.textContent = "Não foi possível esvaziar o carrinho. Tente novamente antes de concluir.";
                    result.hidden = false;
                    return;
                }

                result.textContent = `Simulação concluída: ${method.value}, total de ${currency.format(total)}. O carrinho foi esvaziado. Nenhum pagamento real foi processado.`;
                result.hidden = false;
                form.hidden = true;
            });
        }
    } catch (error) {
        console.error(error);
        showProductError(`Não foi possível conectar à loja: ${error.message}`);
    }
}

startPage();
