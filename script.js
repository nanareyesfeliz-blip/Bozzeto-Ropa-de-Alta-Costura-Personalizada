// Una sola página: las secciones se muestran u ocultan según el #hash.
// Opciones, carrito y usuarios se guardan en localStorage.

const CLAVE_CARRITO = "carrito";
const CLAVE_OPCIONES = "opciones";
const CLAVE_PRENDA = "prenda";
const CLAVE_USUARIOS = "usuarios";
const CLAVE_SESION = "sesion";

function leer(clave, porDefecto) {
    try {
        const valor = localStorage.getItem(clave);
        return valor ? JSON.parse(valor) : porDefecto;
    } catch (e) {
        return porDefecto;
    }
}

function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {}
}

function borrar(clave) {
    try {
        localStorage.removeItem(clave);
    } catch (e) {}
}

/* ---------- Navegación entre secciones ---------- */

const VISTAS = ["inicio", "catalogo", "opciones", "carrito", "sesion", "pago"];

const TITULOS = {
    inicio: "Inicio",
    catalogo: "Catálogo",
    opciones: "Opciones",
    carrito: "Carrito",
    sesion: "Mi cuenta",
    pago: "Pago"
};

let destinoPendiente = "inicio";

function irA(nombre) {
    if (location.hash === "#" + nombre) {
        mostrarVista();
    } else {
        location.hash = nombre;
    }
}

function solicitarAcceso(destino) {
    destinoPendiente = destino;
    cambiarModo("login");

    const mensaje = document.getElementById("mensaje-login");
    if (mensaje) {
        mensaje.textContent =
            "Para utilizar esta función debes iniciar sesión o crear una cuenta.";
    }

    irA("sesion");
}

function requiereSesion(destino) {
    if (usuarioActual()) return true;
    solicitarAcceso(destino);
    return false;
}


function mostrarVista() {
    let nombre = location.hash.replace("#", "");
    if (VISTAS.indexOf(nombre) === -1) nombre = "inicio";

    const usuario = usuarioActual();
    const vistasPrivadas = ["opciones", "carrito", "pago"];

    if (!usuario && vistasPrivadas.includes(nombre)) {
        solicitarAcceso(nombre);
        return;
    }

    document.querySelectorAll(".vista").forEach(function (vista) {
        vista.classList.toggle("activa", vista.dataset.vista === nombre);
    });

    document.querySelectorAll("[data-nav]").forEach(function (enlace) {
        enlace.classList.toggle("activo", enlace.dataset.nav === nombre);
    });

    document.title =
        TITULOS[nombre] + " | Ropa de Alta Costura Personalizada";

    try {
        const drawer = document.getElementById("navbarDrawer");
        if (drawer && drawer.open) drawer.close();
    } catch (e) {}

    if (nombre === "opciones") mostrarOpciones();
    if (nombre === "carrito") mostrarCarrito();
    if (nombre === "sesion") mostrarCuenta();
    if (nombre === "pago") mostrarPago();

    window.scrollTo(0, 0);
}

/* ---------- Formulario de contacto ---------- */

const formContacto = document.getElementById("form-contacto");

if (formContacto) {
    const mensajeContacto =
        document.getElementById("mensaje-contacto");

    formContacto.addEventListener("submit", function (evento) {
        evento.preventDefault();

        mensajeContacto.textContent =
            "¡Mensaje enviado! Nuestro equipo se contactará contigo en las próximas 24 horas para asistencia.";

        formContacto.reset();
    });
}

/* ---------- Catálogo ---------- */

document.querySelectorAll(".btn-agregar").forEach(function (boton) {
    boton.addEventListener("click", function () {
        const nombre = boton.closest(".prenda")
            .querySelector("h3").textContent;

        guardar(CLAVE_PRENDA, nombre);

        if (!requiereSesion("opciones")) return;
        irA("opciones");
    });
});

/* ---------- Opciones de personalización ---------- */

const CAMPOS_OBLIGATORIOS = [
    "talla",
    "color",
    "estampado",
    "modelo"
];

const CAMPOS = CAMPOS_OBLIGATORIOS.concat([
    "accesorios",
    "diseno"
]);

const mensajeOpciones =
    document.getElementById("mensaje-opciones");

function campoOpcion(campo) {
    return document.getElementById("op-" + campo);
}

function mostrarOpciones() {
    const prenda = leer(CLAVE_PRENDA, null);

    const etiqueta = document.getElementById("op-prenda");

    if (prenda) {
        etiqueta.textContent = prenda;
    } else {
        etiqueta.innerHTML =
            'ninguna todavía. Elígela en el <a href="#catalogo">catálogo</a>.';
    }

    const guardadas = leer(CLAVE_OPCIONES, null);

    CAMPOS.forEach(function (campo) {
        const valor =
            guardadas && guardadas[campo] !== undefined
                ? guardadas[campo]
                : null;

        if (valor !== null) {
            campoOpcion(campo).value = valor;
        }
    });

    mensajeOpciones.textContent = "";
}

function leerFormularioOpciones() {
    const opciones = {};

    CAMPOS.forEach(function (campo) {
        opciones[campo] =
            campoOpcion(campo).value.trim();
    });

    return opciones;
}

function faltanDatos(opciones) {
    return CAMPOS_OBLIGATORIOS.some(function (campo) {
        return opciones[campo] === "";
    });
}

// Guardar personalización.

document.getElementById("btn-guardar").addEventListener("click", function () {
    if (!requiereSesion("opciones")) return;

    const opciones = leerFormularioOpciones();

    if (faltanDatos(opciones)) {
        alert(
            "Elige talla, color, estampado y modelo antes de continuar."
        );
        return;
    }

    guardar(CLAVE_OPCIONES, opciones);

    mensajeOpciones.textContent =
        "Personalización guardada.";
});

// Agregar prenda al carrito.

document.getElementById("btn-agregar-carrito").addEventListener("click", function () {
    if (!requiereSesion("carrito")) return;

    const prenda = leer(CLAVE_PRENDA, null);

    if (!prenda) {
        alert("Primero elige una prenda en el catálogo.");
        irA("catalogo");
        return;
    }

    const opciones = leerFormularioOpciones();

    if (faltanDatos(opciones)) {
        alert(
            "Elige talla, color, estampado y modelo antes de agregar el vestido."
        );
        return;
    }

    const carrito = leer(CLAVE_CARRITO, []);

    carrito.push({
        nombre: prenda,
        talla: opciones.talla,
        color: opciones.color,
        estampado: opciones.estampado,
        modelo: opciones.modelo,
        accesorios: opciones.accesorios,
        diseno: opciones.diseno
    });

    guardar(CLAVE_CARRITO, carrito);

    // Reiniciar las opciones para el siguiente vestido.

    borrar(CLAVE_OPCIONES);
    borrar(CLAVE_PRENDA);

    CAMPOS.forEach(function (campo) {
        const el = campoOpcion(campo);

        if (el.tagName === "SELECT") {
            el.selectedIndex = 0;
        } else {
            el.value = "";
        }
    });

    document.getElementById("op-prenda").textContent = "";

    mensajeOpciones.textContent = "";

    mensajeOpciones.appendChild(
        document.createTextNode(prenda + " se agregó al carrito. ")
    );

    const verCarrito = document.createElement("a");
    verCarrito.href = "#carrito";
    verCarrito.textContent = "Ver carrito";

    const otro = document.createElement("a");
    otro.href = "#catalogo";
    otro.textContent = "elegir otro vestido";

    mensajeOpciones.appendChild(verCarrito);

    mensajeOpciones.appendChild(
        document.createTextNode(" o ")
    );

    mensajeOpciones.appendChild(otro);

    mensajeOpciones.appendChild(
        document.createTextNode(".")
    );
});

/* ---------- Carrito ---------- */

const listaCarrito =
    document.getElementById("lista-carrito");

const mensajePedido =
    document.getElementById("mensaje-pedido");

function mostrarCarrito() {
    const carrito = leer(CLAVE_CARRITO, []);

    listaCarrito.innerHTML = "";
    mensajePedido.textContent = "";

    carrito.forEach(function (prenda, indice) {
        const item = document.createElement("li");

        const detalle = document.createElement("span");

        const titulo = document.createElement("strong");
        titulo.textContent = prenda.nombre;

        detalle.appendChild(titulo);
        detalle.appendChild(document.createElement("br"));

        let texto =
            "Talla: " + prenda.talla +
            " | Color: " + prenda.color +
            " | Estampado: " + prenda.estampado +
            " | Modelo: " + prenda.modelo;

        if (
            prenda.accesorios &&
            prenda.accesorios !== "Ninguno"
        ) {
            texto += " | Accesorios: " + prenda.accesorios;
        }

        detalle.appendChild(
            document.createTextNode(texto)
        );

        if (prenda.diseno) {
            detalle.appendChild(
                document.createElement("br")
            );

            detalle.appendChild(
                document.createTextNode(
                    "Diseño personalizado: " + prenda.diseno
                )
            );
        }

        // Botón para quitar productos.

        const quitar = document.createElement("button");

        quitar.className = "btn-quitar";
        quitar.textContent = "Quitar";

        quitar.addEventListener("click", function () {
            const actual = leer(CLAVE_CARRITO, []);

            actual.splice(indice, 1);

            guardar(CLAVE_CARRITO, actual);

            mostrarCarrito();
        });

        item.appendChild(detalle);
        item.appendChild(quitar);

        listaCarrito.appendChild(item);
    });
}

// Botón para poner la orden: muestra la confirmación sin ir al pago.

const btnPedido = document.getElementById("btn-pedido");
const btnIrPago = document.getElementById("btn-ir-pago");

if (btnPedido) {
    btnPedido.textContent = "Poner la orden";

    btnPedido.addEventListener("click", function () {
        if (!requiereSesion("carrito")) return;

        const carrito = leer(CLAVE_CARRITO, []);

        if (carrito.length === 0) {
            mensajePedido.textContent =
                "Tu carrito está vacío. Agrega un vestido primero";
            return;
        }

        mensajePedido.textContent =
            "¡Pedido recibido! El servicio al cliente se contactará contigo en 48 horas laborales para cotizar detalles de la compra";
    });
}

// Este botón es el único que lleva al área de pago.
if (btnIrPago) {
    btnIrPago.addEventListener("click", function () {
        if (!requiereSesion("pago")) return;

        const carrito = leer(CLAVE_CARRITO, []);

        if (carrito.length === 0) {
            mensajePedido.textContent =
                "Tu carrito está vacío. Agrega un vestido primero";
            return;
        }

        irA("pago");
    });
}

/* ---------- Registro e inicio de sesión ---------- */

// Este sistema es una demostración.
// En una página real, la autenticación debe realizarse en un servidor.

function nuevaSal() {
    const bytes = new Uint8Array(8);

    if (window.crypto && crypto.getRandomValues) {
        crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }

    return Array.from(bytes).map(function (b) {
        return b.toString(16).padStart(2, "0");
    }).join("");
}

async function cifrarClave(clave, sal) {
    const datos = sal + clave;

    if (window.crypto && crypto.subtle) {
        const buffer = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(datos)
        );

        return Array.from(new Uint8Array(buffer)).map(function (b) {
            return b.toString(16).padStart(2, "0");
        }).join("");
    }

    let h = 5381;

    for (let i = 0; i < datos.length; i++) {
        h = ((h << 5) + h + datos.charCodeAt(i)) | 0;
    }

    return "d" + h;
}

function usuarioActual() {
    const correo = leer(CLAVE_SESION, null);

    if (!correo) return null;

    return leer(CLAVE_USUARIOS, []).find(function (u) {
        return u.correo === correo;
    }) || null;
}

function mostrarCuenta() {
    const usuario = usuarioActual();

    document.getElementById("panel-cuenta").hidden = !usuario;
    document.getElementById("panel-acceso").hidden = !!usuario;

    const enlace = document.getElementById("nav-sesion");

    if (usuario) {
        document.getElementById("cuenta-nombre").textContent =
            usuario.nombre;

        document.getElementById("cuenta-correo").textContent =
            usuario.correo;

        enlace.textContent = "Mi cuenta";
    } else {
        enlace.textContent = "Iniciar sesión";
    }
}

function cambiarModo(modo) {
    document.getElementById("form-login").hidden =
        modo !== "login";

    document.getElementById("form-registro").hidden =
        modo !== "registro";

    document.querySelectorAll(".pestana").forEach(function (p) {
        p.classList.toggle(
            "activa",
            p.dataset.modo === modo
        );
    });
}

document.querySelectorAll(".pestana").forEach(function (pestana) {
    pestana.addEventListener("click", function () {
        cambiarModo(pestana.dataset.modo);
    });
});

// Registro.

document.getElementById("form-registro").addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const mensaje =
        document.getElementById("mensaje-registro");

    const nombre =
        document.getElementById("reg-nombre").value.trim();

    const correo =
        document.getElementById("reg-correo").value.trim().toLowerCase();

    const clave =
        document.getElementById("reg-clave").value;

    const clave2 =
        document.getElementById("reg-clave2").value;

    if (nombre === "" || correo === "" || clave === "") {
        mensaje.textContent = "Completa todos los campos.";
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        mensaje.textContent =
            "Escribe un correo electrónico válido.";
        return;
    }

    if (clave.length < 6) {
        mensaje.textContent =
            "La contraseña debe tener al menos 6 caracteres.";
        return;
    }

    if (clave !== clave2) {
        mensaje.textContent =
            "Las contraseñas no coinciden.";
        return;
    }

    const usuarios = leer(CLAVE_USUARIOS, []);

    if (usuarios.some(function (u) {
        return u.correo === correo;
    })) {
        mensaje.textContent =
            "Ese correo ya está registrado. Inicia sesión.";
        return;
    }

    const sal = nuevaSal();

    usuarios.push({
        nombre: nombre,
        correo: correo,
        sal: sal,
        clave: await cifrarClave(clave, sal)
    });

    guardar(CLAVE_USUARIOS, usuarios);
    guardar(CLAVE_SESION, correo);

    evento.target.reset();

    mensaje.textContent = "";

    mostrarCuenta();

    const destino = destinoPendiente || "inicio";
        destinoPendiente = "inicio";
        irA(destino);
});

// Inicio de sesión.

document.getElementById("form-login").addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const mensaje =
        document.getElementById("mensaje-login");

    const correo =
        document.getElementById("login-correo").value.trim().toLowerCase();

    const clave =
        document.getElementById("login-clave").value;

    const usuario = leer(CLAVE_USUARIOS, []).find(function (u) {
        return u.correo === correo;
    });

    if (
        !usuario ||
        (await cifrarClave(clave, usuario.sal)) !== usuario.clave
    ) {
        mensaje.textContent =
            "Correo o contraseña incorrectos.";
        return;
    }

    guardar(CLAVE_SESION, correo);

    evento.target.reset();

    mensaje.textContent = "";

    mostrarCuenta();

    const destino = destinoPendiente || "inicio";
        destinoPendiente = "inicio";
        irA(destino);
});

// Cerrar sesión.

document.getElementById("btn-logout").addEventListener("click", function () {
    borrar(CLAVE_SESION);

    cambiarModo("login");

    mostrarCuenta();

    irA("sesion");
});

/* ---------- Arranque ---------- */

window.addEventListener("hashchange", mostrarVista);

mostrarCuenta();
mostrarVista();

/* ---------- Área de Pago ---------- */

function mostrarPago() {
    const carrito = leer(CLAVE_CARRITO, []);

    const lista = document.getElementById("pago-lista");
    const avisoVacio = document.getElementById("pago-vacio");
    const formPago = document.getElementById("form-pago");
    const msg = document.getElementById("mensaje-pago");

    if (!lista || !avisoVacio || !formPago || !msg) return;

    msg.className = "mt-3 alert d-none";
    msg.textContent = "";

    if (carrito.length === 0) {
        lista.innerHTML = "";

        avisoVacio.classList.remove("d-none");

        formPago.style.display = "none";

        return;
    }

    avisoVacio.classList.add("d-none");

    formPago.style.display = "block";

    lista.innerHTML = "";

    carrito.forEach(function (prenda) {
        const li = document.createElement("li");

        li.className = "list-group-item";

        const titulo = document.createElement("strong");

        titulo.textContent = prenda.nombre || "Prenda";

        const detalle = document.createElement("div");

        detalle.className = "text-muted small";

        detalle.textContent =
            "Talla: " + (prenda.talla || "N/A") +
            " | Color: " + (prenda.color || "N/A") +
            " | Modelo: " + (prenda.modelo || "N/A");

        li.appendChild(titulo);
        li.appendChild(detalle);

        lista.appendChild(li);
    });
}

// Validar formulario de pago.

const formPago = document.getElementById("form-pago");

if (formPago) {
    formPago.addEventListener("submit", function (evento) {
        evento.preventDefault();

        if (!requiereSesion("pago")) return;

        const msg =
            document.getElementById("mensaje-pago");

        const nombre =
            document.getElementById("pago-nombre").value.trim();

        const tarjeta =
            document.getElementById("pago-tarjeta").value.replace(/\s/g, "");

        const vence =
            document.getElementById("pago-vence").value.trim();

        const cvv =
            document.getElementById("pago-cvv").value.trim();

        msg.classList.remove(
            "d-none",
            "alert-success",
            "alert-danger"
        );

        if (!nombre || !tarjeta || !vence || !cvv) {
            msg.classList.add("alert-danger");
            msg.textContent =
                "Por favor completa todos los campos.";
            return;
        }

        if (!/^\d{13,19}$/.test(tarjeta)) {
            msg.classList.add("alert-danger");
            msg.textContent =
                "El número de tarjeta de prueba debe tener entre 13 y 19 dígitos.";
            return;
        }

        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vence)) {
            msg.classList.add("alert-danger");
            msg.textContent =
                "Formato de vencimiento incorrecto. Usa MM/AA.";
            return;
        }

        if (!/^\d{3,4}$/.test(cvv)) {
            msg.classList.add("alert-danger");
            msg.textContent =
                "El CVV de prueba debe tener 3 o 4 dígitos.";
            return;
        }

        // No se procesa un pago bancario real.
        // Es únicamente una simulación académica.

        borrar(CLAVE_CARRITO);

        formPago.reset();

        msg.classList.add("alert-success");

        msg.textContent =
            "¡Pago completado! Nos comunicaremos contigo para coordinar la confección y entrega.";

        mostrarCarrito();
    });
}
