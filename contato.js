"use strict";

const contactForm = document.getElementById("contact-form");
const contactStatus = document.getElementById("contact-status");

async function readResponse(response) {
    const text = await response.text();

    try {
        return JSON.parse(text);
    } catch {
        if (text.trimStart().startsWith("<?php")) {
            throw new Error("O Live Server não executa PHP. No VS Code, rode a tarefa 'Iniciar site com PHP' e abra http://127.0.0.1:8000/contato.html.");
        }
        throw new Error("Resposta inválida do servidor. Confira se a API api/contato.php está acessível.");
    }
}

contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    contactStatus.textContent = "Enviando mensagem...";

    const dados = {
        name: document.getElementById("nome").value.trim(),
        email: document.getElementById("email").value.trim(),
        message: document.getElementById("mensagem").value.trim()
    };

    try {
        const response = await fetch("api/contato.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dados)
        });
        const resultado = await readResponse(response);

        if (!response.ok) {
            throw new Error(resultado.error || "Não foi possível enviar a mensagem.");
        }

        contactStatus.textContent = resultado.message;
        contactForm.reset();
    } catch (error) {
        contactStatus.textContent = error.message;
    }
});
