function ohmschesGesetz() {
    document.getElementById("ohm-rechner").hidden = false;
}

function berechneStrom() {

    const spannung = document.getElementById("spannung").valueAsNumber;
    const widerstand = document.getElementById("widerstand").valueAsNumber;

    if (!Number.isFinite(spannung) || !Number.isFinite(widerstand) || widerstand <= 0) {
        document.getElementById("ergebnis").textContent = "Bitte gültige Werte eingeben.";
        return;
    }

    const strom = spannung / widerstand;

    document.getElementById("ergebnis").textContent =
        "Stromstärke: " + strom.toLocaleString("de-DE", {
    maximumFractionDigits: 3 + "A";
})
}