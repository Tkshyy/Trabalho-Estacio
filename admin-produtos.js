"use strict";

const apiUrl = "api/produtos.php";
const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const message = document.getElementById("message");
const loading = document.getElementById("loading");
const cancelButton = document.getElementById("cancel-edit");

function showMessage(text) {
    message.textContent = text;
}

async function request(url, options) {
    const response = await fetch(url, options);
    const text = await response.text();
    let data;

    try {
        data = JSON.parse(text);
    } catch {
        if (text.trimStart().startsWith("<?php")) {
            throw new Error("O Live Server não executa PHP. No VS Code, rode a tarefa 'Iniciar site com PHP' e abra http://127.0.0.1:8000/admin-produtos.html.");
        }
        throw new Error("Resposta inválida do servidor. Confira se a API api/produtos.php está acessível.");
    }

    if (!response.ok) {
        throw new Error(data.error || "A solicitação não foi concluída.");
    }

    return data;
}

function createId(name) {
    return name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function clearForm() {
    form.reset();
    document.getElementById("product-id").value = "";
    document.getElementById("form-title").textContent = "Cadastrar produto";
    form.querySelector('button[type="submit"]').textContent = "Salvar produto";
    cancelButton.hidden = true;
}

function editProduct(product) {
    document.getElementById("product-id").value = product.id;
    document.getElementById("name").value = product.name;
    document.getElementById("description").value = product.description;
    document.getElementById("price").value = product.price;
    document.getElementById("stock").value = product.stock;
    document.getElementById("image").value = product.image;
    document.getElementById("category").value = product.category;
    document.getElementById("form-title").textContent = "Editar produto";
    form.querySelector('button[type="submit"]').textContent = "Salvar alterações";
    cancelButton.hidden = false;
    form.scrollIntoView({ behavior: "smooth" });
}

function showProducts(products) {
    productList.replaceChildren();

    if (products.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "Nenhum produto cadastrado.";
        productList.append(empty);
        return;
    }

    for (const product of products) {
        const item = document.createElement("li");
        item.className = "product-item";

        const info = document.createElement("div");
        const name = document.createElement("h3");
        name.textContent = product.name;
        const details = document.createElement("p");
        details.textContent = `${product.id} · R$ ${Number(product.price).toFixed(2)} · Estoque: ${product.stock}`;
        info.append(name, details);

        const actions = document.createElement("div");
        actions.className = "product-actions";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-button";
        editButton.textContent = "Editar";
        editButton.addEventListener("click", () => editProduct(product));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Excluir";
        deleteButton.addEventListener("click", async () => {
            if (!window.confirm(`Excluir "${product.name}"?`)) {
                return;
            }

            try {
                await request(`${apiUrl}?id=${encodeURIComponent(product.id)}`, { method: "DELETE" });
                showMessage("Produto excluído.");
                await loadProducts();
            } catch (error) {
                showMessage(error.message);
            }
        });

        actions.append(editButton, deleteButton);
        item.append(info, actions);
        productList.append(item);
    }
}

async function loadProducts() {
    loading.hidden = false;
    try {
        const products = await request(apiUrl);
        showProducts(products);
    } catch (error) {
        showMessage(`Não foi possível carregar os produtos: ${error.message}`);
    } finally {
        loading.hidden = true;
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentId = document.getElementById("product-id").value;
    const product = {
        id: currentId || createId(document.getElementById("name").value),
        name: document.getElementById("name").value.trim(),
        description: document.getElementById("description").value.trim(),
        price: Number(document.getElementById("price").value),
        stock: Number(document.getElementById("stock").value),
        image: document.getElementById("image").value.trim(),
        category: document.getElementById("category").value
    };

    try {
        await request(currentId ? `${apiUrl}?id=${encodeURIComponent(currentId)}` : apiUrl, {
            method: currentId ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(product)
        });

        showMessage(currentId ? "Produto atualizado." : "Produto cadastrado.");
        clearForm();
        await loadProducts();
    } catch (error) {
        showMessage(error.message);
    }
});

cancelButton.addEventListener("click", clearForm);
loadProducts();
