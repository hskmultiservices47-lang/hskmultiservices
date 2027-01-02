// ==========================================
// 1. CONFIGURATION ET INITIALISATION FIREBASE
// HSK MULTISERVICES
// ==========================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getFirestore,
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Configuration de ton projet Firebase
const firebaseConfig = {
    apiKey: "AIzaSyAB8WEjaciZ9efDtQIreo1JY38P2aXuQGQ",
    authDomain: "hsk-multiservices.firebaseapp.com",
    projectId: "hsk-multiservices",
    storageBucket: "hsk-multiservices.firebasestorage.app",
    messagingSenderId: "480812002063",
    appId: "1:480812002063:web:1fe5d50faf1fd82dd6ec7a",
    measurementId: "G-TG4E6CKR47"
};

// Initialisation Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Informations générales
const adminEmail = "ac2855153@gmail.com";
// Variables principales
let produitsDisponibles = [];
let panier = [];

let favoris = JSON.parse(
    localStorage.getItem("hsk-favoris") || "[]"
);

let modeFavoris = false;
// ==========================================
// INSCRIPTION DES VENDEURS HSK
// ==========================================

const formulaireVendeur = document.getElementById("formulaire-vendeur");

if (formulaireVendeur) {
    formulaireVendeur.addEventListener("submit", async evenement => {
        evenement.preventDefault();

        const nom = document.getElementById("vendeur-nom").value.trim();
        const boutique = document.getElementById("vendeur-boutique").value.trim();
        const email = document.getElementById("vendeur-email").value.trim();
        const whatsapp = document.getElementById("vendeur-whatsapp").value.trim();
        const ville = document.getElementById("vendeur-ville").value.trim();
        const categorie = document.getElementById("vendeur-categorie").value;
        const motDePasse = document.getElementById("vendeur-mot-de-passe").value;

        const message = document.getElementById("message-vendeur");

        if (motDePasse.length < 8) {
            message.textContent = "Le mot de passe doit contenir au moins 8 caractères.";
            return;
        }

        try {
            message.textContent = "Inscription en cours...";

            const resultat = await createUserWithEmailAndPassword(
                auth,
                email,
                motDePasse
            );

            await addDoc(collection(db, "vendeurs"), {
                uid: resultat.user.uid,
                nom,
                boutique,
                email,
                whatsapp,
                ville,
                categorie,
                statut: "en_attente",
                dateCreation: new Date()
            });

            message.textContent =
    "Votre demande a été envoyée. Elle attend la validation de l'administrateur.";

await signOut(auth);

formulaireVendeur.reset();
        } catch (erreur) {
            console.error("Erreur inscription vendeur :", erreur);

            message.textContent =
                erreur.code === "auth/email-already-in-use"
                    ? "Cette adresse e-mail est déjà utilisée."
                    : "Une erreur est survenue. Vérifiez les informations et réessayez.";
        }
    });
}
// ==========================================
// 2. GESTION DES FAVORIS
// ==========================================

function sauvegarderFavoris() {
    localStorage.setItem(
        "hsk-favoris",
        JSON.stringify(favoris)
    );
}

function basculerFavori(id) {
    const identifiant = String(id);

    if (favoris.includes(identifiant)) {
        favoris = favoris.filter(
            favori => favori !== identifiant
        );
    } else {
        favoris.push(identifiant);
    }

    sauvegarderFavoris();

    afficherProduits();
}
window.basculerFavori = basculerFavori;

// Afficher ou masquer les favoris
const boutonFavoris = document.getElementById("show-favorites");

if (boutonFavoris) {
    boutonFavoris.addEventListener("click", () => {
        modeFavoris = !modeFavoris;

        afficherProduits();
    });
}


// ==========================================
// 3. GESTION DU PANIER
// ==========================================

function ajouterAuPanier(produit) {
    const produitExistant = panier.find(
        article => String(article.id) === String(produit.id)
    );

    if (produitExistant) {
        produitExistant.quantite++;
    } else {
        panier.push({
            ...produit,
            quantite: 1
        });
    }

    afficherPanier();
}
function ajouterAuPanierDepuisPage(id) {
    const produit = produitsDisponibles.find(
        p => String(p.id) === String(id)
    );

    if (!produit) return;

    const article = panier.find(
        p => String(p.id) === String(id)
    );

    if (article) {
        article.quantite += 1;
    } else {
        panier.push({
            ...produit,
            quantite: 1
        });
    }

    afficherPanier();
}

window.ajouterAuPanierDepuisPage = ajouterAuPanierDepuisPage;
function supprimerDuPanier(id) {
    panier = panier.filter(
        article => String(article.id) !== String(id)
    );

    afficherPanier();
}

function modifierQuantite(id, changement) {
    const article = panier.find(
        element => String(element.id) === String(id)
    );

    if (!article) return;

    article.quantite += changement;

    if (article.quantite <= 0) {
        supprimerDuPanier(id);
    } else {
        afficherPanier();
    }
}

function afficherPanier() {
    const conteneur = document.getElementById("cart-container");

    if (!conteneur) return;

    if (panier.length === 0) {
        conteneur.innerHTML = "<p>Votre panier est vide.</p>";
        return;
    }

    let total = 0;

    conteneur.innerHTML = panier.map(article => {
        const prix = Number(article.prix) || 0;
        total += prix * article.quantite;

        return `
            <div class="cart-item">
                <h4>${article.nom}</h4>
                <p>Prix : ${prix} FG</p>

                <button onclick="modifierQuantite('${article.id}', -1)">-</button>

                <span>${article.quantite}</span>

                <button onclick="modifierQuantite('${article.id}', 1)">+</button>

                <button onclick="supprimerDuPanier('${article.id}')">
                    Supprimer
                </button>
            </div>
        `;
    }).join("");

    conteneur.innerHTML += `
        <h3>Total : ${total.toLocaleString("fr-FR")} FG</h3>
    `;
}
window.modifierQuantite = modifierQuantite;
window.supprimerDuPanier = supprimerDuPanier;
function voirDetailsProduit(id) {
    const produit = produitsDisponibles.find(
        p => String(p.id) === String(id)
    );

    if (!produit) return;

    const ancienne = document.getElementById("details-modal");
    if (ancienne) ancienne.remove();

    const modal = document.createElement("div");
    modal.id = "details-modal";
    modal.className = "details-modal";

    const contenu = document.createElement("div");
    contenu.className = "details-contenu";

    const fermer = document.createElement("button");
    fermer.className = "details-fermer";
    fermer.textContent = "✖";
    fermer.onclick = () => modal.remove();

    const image = document.createElement("img");
    image.src = produit.image || produit.photo || "";
    image.alt = produit.nom;
    image.className = "details-image";

    const nom = document.createElement("h2");
    nom.textContent = produit.nom;

    const prix = document.createElement("p");
    prix.className = "details-prix";
    prix.textContent =
        Number(produit.prix || 0).toLocaleString("fr-FR") + " GNF";

    const description = document.createElement("p");
    description.textContent = produit.description || "";

    const categorie = document.createElement("p");
    categorie.textContent = "Catégorie : " + produit.categorie;
const boutonFavori = document.createElement("button");
boutonFavori.className = "details-favori";

boutonFavori.textContent =
    favoris.includes(String(produit.id))
        ? "❤️ Retirer des favoris"
        : "🤍 Ajouter aux favoris";

boutonFavori.onclick = () => {
    basculerFavori(produit.id);

    boutonFavori.textContent =
        favoris.includes(String(produit.id))
            ? "❤️ Retirer des favoris"
            : "🤍 Ajouter aux favoris";
};
    const commander = document.createElement("button");
    commander.className = "details-commander";
    commander.textContent = "📱 Commander sur WhatsApp";
    commander.onclick = () => commanderWhatsApp(produit.id);

    contenu.append(
    fermer, image, nom, prix,
    description, categorie, boutonFavori, commander
);

    modal.appendChild(contenu);
    document.body.appendChild(modal);

    modal.onclick = e => {
        if (e.target === modal) modal.remove();
    };
}

window.voirDetailsProduit = voirDetailsProduit;
function commanderWhatsApp(id) {
    const produit = produitsDisponibles.find(
        p => String(p.id) === String(id)
    );

    if (!produit) return;

    const ancienne = document.getElementById("commande-client");
    if (ancienne) ancienne.remove();

    const villes = {
        "Conakry": [
            "Kaloum", "Dixinn", "Matam", "Ratoma",
            "Matoto", "Gbessia", "Sangoyah",
            "Kagbelen", "Lambanyi"
        ],
        "Kindia": [],
        "Labé": [],
        "Mamou": [],
        "Kankan": [],
        "Faranah": [],
        "Boké": [],
        "N'Zérékoré": [],
        "Coyah": [],
        "Dubréka": [],
        "Boffa": [],
        "Fria": [],
        "Gaoual": [],
        "Koundara": [],
        "Dinguiraye": [],
        "Dabola": [],
        "Kouroussa": [],
        "Kérouané": [],
        "Mandiana": [],
        "Siguiri": [],
        "Kissidougou": [],
        "Guéckédou": [],
        "Macenta": [],
        "Beyla": [],
        "Lola": [],
        "Yomou": [],
        "Koubia": [],
        "Lélouma": [],
        "Mali": [],
        "Tougué": [],
        "Dalaba": [],
        "Pita": [],
        "Télimélé": [],
        "Autre ville": []
    };

    const modal = document.createElement("div");
    modal.id = "commande-client";
    modal.className = "product-modal-overlay";
    modal.style.display = "flex";

    modal.innerHTML = `
        <div class="product-modal"
             style="max-height:85vh; overflow-y:auto;">

            <button type="button" id="fermer-commande"
                class="close-modal">✕</button>

            <h2>🛒 Votre commande</h2>
            ${produit.image ? `
    <img src="${produit.image}"
         alt="Photo du produit"
         style="display:block; width:100%; max-width:220px;
                max-height:180px; object-fit:contain;
                margin:12px auto; border-radius:10px;">
` : ""}

            <form id="form-commande">

                <p>👤 Votre nom</p>
                <input id="client-nom" required
                    placeholder="Entrez votre nom">

                <p>🏙️ Votre ville</p>
                <select id="client-ville" required>
                    <option value="">Choisir une ville</option>
                </select>

                <p>📍 Votre quartier</p>
                <select id="client-quartier" required>
                    <option value="">Choisir un quartier</option>
                </select>

                <input id="quartier-autre" hidden
                    placeholder="Écrivez votre quartier">

                    <p>🔢 Quantité souhaitée</p>
<input
    type="number"
    id="client-quantite"
    min="1"
    value="1"
    required
>
<p id="prix-total">
    Total : 0 FG
</p>

                    <p>🎨 Couleur souhaitée</p>
<select id="client-couleur" required>
    <option value="">Choisir une couleur</option>
    <option>Noir</option>
    <option>Blanc</option>
    <option>Rouge</option>
    <option>Bleu</option>
    <option>Vert</option>
    <option>Jaune</option>
    <option>Gris</option>
    <option>Autre</option>
    <option>Non applicable</option>
</select>

<p>📏 Taille souhaitée</p>
<select id="client-taille" required>
    <option value="">Choisir une taille</option>
    <option>XS</option>
    <option>S</option>
    <option>M</option>
    <option>L</option>
    <option>XL</option>
    <option>XXL</option>
    <option>XXXL</option>
    <option>Autre</option>
    <option>Non applicable</option>
</select>

                <p>💬 Commentaire facultatif</p>
                <textarea id="client-commentaire"
                    rows="3"
                    placeholder="Couleur, taille, livraison..."
                    style="width:100%; padding:10px;
                    border-radius:8px; resize:vertical;">
                </textarea>

                <button type="submit">
                    Commander sur WhatsApp
                </button>

            </form>
        </div>
    `;

    document.body.appendChild(modal);
    const quantite = modal.querySelector("#client-quantite");
const total = modal.querySelector("#prix-total");

function calculerTotal() {
    const nombre = Math.max(1, Number(quantite.value) || 1);
    const montant = produit.prix * nombre;

    total.textContent = "Total : " +
        montant.toLocaleString("fr-FR") + " FG";
}

quantite.addEventListener("input", calculerTotal);
calculerTotal();

    const ville = modal.querySelector("#client-ville");
    const quartier = modal.querySelector("#client-quartier");
    const autre = modal.querySelector("#quartier-autre");

    Object.keys(villes).forEach(v => {
        ville.add(new Option(v, v));
    });

    ville.addEventListener("change", () => {
        quartier.innerHTML =
            '<option value="">Choisir un quartier</option>';

        (villes[ville.value] || []).forEach(q => {
            quartier.add(new Option(q, q));
        });

        quartier.add(new Option("Autre quartier", "autre"));

        autre.hidden = true;
        autre.required = false;
        autre.value = "";
    });

    quartier.addEventListener("change", () => {
        autre.hidden = quartier.value !== "autre";
        autre.required = quartier.value === "autre";
    });

    modal.querySelector("#fermer-commande").onclick = () => {
        modal.remove();
    };

    modal.querySelector("#form-commande").onsubmit = e => {
        e.preventDefault();

        const nom = modal.querySelector("#client-nom").value.trim();

        const q = quartier.value === "autre"
            ? autre.value.trim()
            : quartier.value;

        const commentaire = modal.querySelector(
            "#client-commentaire"
        ).value.trim();
        const couleur = modal.querySelector("#client-couleur").value;
const taille = modal.querySelector("#client-taille").value;

      if (!nom || !q) return;

if (!Number.isInteger(Number(quantite.value)) ||
    Number(quantite.value) < 1) {
    alert("Veuillez choisir une quantité valide.");
    return;
}
        const categorie = produit.categorie.toLowerCase().trim();

        const whatsapp = [
            "électronique", "electronique",
            "téléphones", "telephones",
            "ordinateurs", "accessoires"
        ].includes(categorie)
            ? "224627442147"
            : "971526818823";
        
       const photo = produit.image
    ? new URL(produit.image, window.location.href).href
    : "";

const message =
    "Bonjour HSK MULTISERVICES, je souhaite commander :\n\n" +
    "📦 Produit : " + produit.nom + "\n" +
    "🖼️ Photo : " + (photo || "Non disponible") + "\n" +
  "💰 Prix unitaire : " + produit.prix.toLocaleString("fr-FR") + " FG\n" +
"🔢 Quantité : " + quantite.value + "\n" +
"💵 Total : " + (produit.prix * Number(quantite.value)).toLocaleString("fr-FR") + " FG\n" +
    "📂 Catégorie : " + produit.categorie + "\n\n" +
    "🎨 Couleur : " + couleur + "\n" +
"📏 Taille : " + taille + "\n\n" +
    "👤 Nom : " + nom + "\n" +
    "🏙️ Ville : " + ville.value + "\n" +
    "📍 Quartier : " + q + "\n" +
    "💬 Commentaire : " + (commentaire || "Aucun");

const lien = "https://wa.me/" + whatsapp +
    "?text=" + encodeURIComponent(message);
        if (confirm(
    "Votre commande est prête !\n\n" +
    "Voulez-vous continuer sur WhatsApp ?"
)) {
    window.location.href = lien;
}
    };
}

window.commanderWhatsApp = commanderWhatsApp;
// ==========================================
// 4. AFFICHAGE DES PRODUITS
// ==========================================
function normaliserProduit
(documentFirebase) {
    const donnees = documentFirebase.data();

return {
    id: documentFirebase.id,
    codeBarres: donnees.codeBarres || "",
    nom: donnees.nom || donnees.name || donnees.titre || "Produit sans nom",
        prix: Number(donnees.prix || donnees.price || 0),
        categorie: donnees.categorie || donnees.category || "Autres",
    sousCategorie: donnees.sousCategorie || "",
        image: donnees.image || donnees.photo || "",
        description: donnees.description || "",
        badge: donnees.badge || "",
        ancienPrix: donnees.ancienPrix || ""
    };
}

async function afficherProduits
() {
    const conteneur = document.getElementById("products-list");

    if (!conteneur) return;

    conteneur.innerHTML = "<p>Chargement des produits...</p>";

    try {
        console.log("Chargement des produits depuis Firebase...");

        const resultat = await getDocs(collection(db, "produits"));

        produitsDisponibles = resultat.docs.map(normaliserProduit);

        console.log("Produits récupérés :", produitsDisponibles);

        const recherche = (
            document.getElementById("search-product")?.value || ""
        ).toLowerCase().trim();

        const categorie =
            document.getElementById("filter-category")?.value || "all";

        const tri =
            document.getElementById("sort-products")?.value || "default";

        let produits = [...produitsDisponibles];

        // RECHERCHE
        if (recherche) {
            produits = produits.filter(produit =>
                produit.nom.toLowerCase().includes(recherche) ||
                produit.description.toLowerCase().includes(recherche)
            );
        }

        // FILTRE PAR CATÉGORIE
        if (categorie !== "all") {
            produits = produits.filter(
                produit => produit.categorie === categorie
            );
        }

        // FILTRE FAVORIS
        if (modeFavoris) {
            produits = produits.filter(
                produit => favoris.includes(String(produit.id))
            );
        }

        // TRI DES PRIX
        if (tri === "price-asc") {
            produits.sort((a, b) => a.prix - b.prix);
        }

        if (tri === "price-desc") {
            produits.sort((a, b) => b.prix - a.prix);
        }

        // COMPTEUR
        const compteur = document.getElementById("products-count");

        if (compteur) {
            compteur.textContent = `${produits.length} produit(s)`;
        }

        // AUCUN PRODUIT
        if (produits.length === 0) {
            conteneur.innerHTML = "<p>Aucun produit trouvé.</p>";
            return;
        }

        // AFFICHAGE
        conteneur.innerHTML = produits.map(produit => `
            <div class="product-card">

                <img
                    src="${produit.image}"
                    alt="${produit.nom}"
                    class="product-image"
                    onerror="this.style.display='none'"
                >

                <h3>${produit.nom}</h3>

                <p>${produit.description}</p>

                <p class="prix-produit">
    <strong>${produit.prix.toLocaleString("fr-FR")} FG</strong>
</p>

                <p>Catégorie : ${produit.categorie}</p>
                
<button onclick="voirDetailsProduit('${produit.id}')">
    Voir détails
</button>

<button onclick="commanderWhatsApp('${produit.id}')">
    Commander WhatsApp
</button>

</div>
`).join("");

} catch (erreur) {
        console.error("Erreur de chargement des produits :", erreur);
        conteneur.innerHTML = "<p>Impossible de charger les produits.</p>";
    }
}


// Afficher les produits dans l'administration
async function afficherProduitsAdmin() {
    const conteneur = document.getElementById("admin-products-list");

    if (!conteneur) return;

    if (!auth.currentUser || auth.currentUser.email !== adminEmail) {
        conteneur.innerHTML = "<p>Accès administrateur nécessaire.</p>";
        return;
    }

    try {
        const resultat = await getDocs(collection(db, "produits"));

        const produits = resultat.docs.map(normaliserProduit);

        if (produits.length === 0) {
            conteneur.innerHTML = "<p>Aucun produit enregistré.</p>";
            return;
        }

        conteneur.innerHTML = produits.map(produit => `
            <div class="product-card">
                <h4>${produit.nom}</h4>
                <p>Prix : ${produit.prix.toLocaleString("fr-FR")} FG</p>
                <p>Catégorie : ${produit.categorie}</p>

                <button type="button" data-action="modifier" data-id="${produit.id}">
                    Modifier
                </button>

                <button type="button" data-action="supprimer" data-id="${produit.id}">
                    Supprimer
                </button>
            </div>
        `).join("");

        // Gérer les boutons
        conteneur.querySelectorAll("button").forEach(bouton => {
            bouton.addEventListener("click", () => {
                const id = bouton.dataset.id;

                if (bouton.dataset.action === "modifier") {
                    modifierProduit(id);
                }

                if (bouton.dataset.action === "supprimer") {
                    supprimerProduit(id);
                }
            });
        });

    } catch (erreur) {
        console.error("Erreur des produits administrateur :", erreur);
        conteneur.innerHTML = "<p>Impossible de charger les produits.</p>";
    }
}


// Supprimer un produit
async function supprimerProduit(id) {
    if (!auth.currentUser) {
        alert("Connexion administrateur nécessaire.");
        return;
    }

    if (!confirm("Voulez-vous vraiment supprimer ce produit ?")) {
        return;
    }

    try {
        await deleteDoc(doc(db, "produits", id));

        alert("Produit supprimé avec succès.");

        await afficherProduits();
        await afficherProduitsAdmin();

    } catch (erreur) {
        console.error(erreur);
        alert("Impossible de supprimer ce produit.");
    }
}

// Modifier un produit
async function modifierProduit(id) {
    if (!auth.currentUser) {
        alert("Connexion administrateur nécessaire.");
        return;
    }

    const produit = produitsDisponibles.find(
        element => String(element.id) === String(id)
    );

    if (!produit) {
        alert("Produit introuvable. Recharge la liste des produits.");
        return;
    }

    const nouveauNom = prompt("Nouveau nom :", produit.nom);

    if (nouveauNom === null || nouveauNom.trim() === "") return;

    const nouveauPrix = prompt("Nouveau prix :", produit.prix);

    if (nouveauPrix === null || nouveauPrix.trim() === "") return;

    if (!Number.isFinite(Number(nouveauPrix)) || Number(nouveauPrix) < 0) {
        alert("Le prix doit être un nombre positif.");
        return;
    }

    try {
        await updateDoc(doc(db, "produits", id), {
            nom: nouveauNom.trim(),
            prix: Number(nouveauPrix)
        });

        alert("Produit modifié avec succès.");

        await afficherProduits();
        await afficherProduitsAdmin();

    } catch (erreur) {
        console.error(erreur);
        alert("Impossible de modifier ce produit.");
    }
}
// ==========================================
// 8. CONNEXION ADMINISTRATEUR
// ==========================================

// Connexion
const boutonConnexion = document.getElementById("admin-login-button");

if (boutonConnexion) {
    boutonConnexion.addEventListener("click", async () => {
        const email = document.getElementById("admin-email")?.value.trim();
        const motDePasse = document.getElementById("admin-password")?.value;
        const message = document.getElementById("admin-message");

        if (!email || !motDePasse) {
            if (message) message.textContent = "Remplissez tous les champs.";
            return;
        }

        try {
            await setPersistence(auth, browserSessionPersistence);

            const resultat = await signInWithEmailAndPassword(
                auth,
                email,
                motDePasse
            );

            if (resultat.user.email !== adminEmail) {
                await signOut(auth);
                throw new Error("Ce compte n'est pas autorisé.");
            }

            if (message) message.textContent = "Connexion réussie !";

        } catch (erreur) {
            console.error(erreur);

            if (message) {
                message.textContent = "Échec de connexion. Vérifiez vos identifiants.";
            }
        }
    });
}

// Déconnexion
const boutonDeconnexion = document.getElementById("admin-logout-button");

if (boutonDeconnexion) {
    boutonDeconnexion.addEventListener("click", async () => {
        try {
            await signOut(auth);
        } catch (erreur) {
            console.error(erreur);
        }
    });
}

// Surveillance de la connexion
onAuthStateChanged(auth, utilisateur => {
    const panneau = document.getElementById("admin-panel");

    if (panneau) {
        panneau.style.display =
            utilisateur && utilisateur.email === adminEmail
                ? "block"
                : "none";
    }

    if (utilisateur && utilisateur.email === adminEmail) {
        afficherProduitsAdmin();
        afficherAvisAdmin();
    }
});
// ==========================================
// 9. AJOUTER UN PRODUIT
// ==========================================

const formulaireProduit = document.getElementById("product-form");

if (formulaireProduit) {
    formulaireProduit.addEventListener("submit", async evenement => {
        evenement.preventDefault();

        if (!auth.currentUser || auth.currentUser.email !== adminEmail) {
            alert("Connexion administrateur nécessaire.");
            return;
        }
        const codeBarres = formulaireProduit.querySelector('[name="codeBarres"]')?.value.trim() || "";
        const nom = formulaireProduit.querySelector('[name="nom"]')?.value.trim();
        const prix = Number(formulaireProduit.querySelector('[name="prix"]')?.value);
        const categorie = formulaireProduit.querySelector('[name="categorie"]')?.value.trim();
        const image = formulaireProduit.querySelector('[name="image"]')?.value.trim();
        console.log("Photo sélectionnée :", photoProduitHSK);
console.log("Lien photo :", image);
console.log("Photo enregistrée :", image || photoProduitHSK || "");
        const description = formulaireProduit.querySelector('[name="description"]')?.value.trim();

        const message = document.getElementById("product-message");
        const sousCategorie = document.getElementById("product-subcategory").value;

       if (!nom || !categorie || !Number.isFinite(prix) || prix < 0) {
    if (message) message.textContent = "Veuillez remplir correctement les champs obligatoires.";
    return;
}

       try {
           console.log("Photo sélectionnée :", photoProduitHSK);
console.log("Lien photo :", image);
console.log("Photo qui sera enregistrée :", image || photoProduitHSK || "");
    await addDoc(collection(db, "produits"), {
        codeBarres,
        nom,
        prix,
        categorie,
        sousCategorie,
              image: image || photoProduitHSK || "",
                description: description || "",
                dateCreation: new Date()
            });

            if (message) {
                message.textContent = "Produit ajouté avec succès !";
            }

            formulaireProduit.reset();
           photoProduitHSK = null;

            await afficherProduits();
            await afficherProduitsAdmin();

        } catch (erreur) {
            console.error("Erreur d'ajout :", erreur);

            if (message) {
                message.textContent = "Impossible d'ajouter le produit.";
            }
        }
    });
}
// ==========================================
// 10. GESTION DES AVIS CLIENTS
// ==========================================

// Envoyer un avis client
const formulaireAvis = document.getElementById("review-form");

if (formulaireAvis) {
    formulaireAvis.addEventListener("submit", async evenement => {
        evenement.preventDefault();

        const nom = document.getElementById("review-name")?.value.trim();
        const note = Number(document.getElementById("review-rating")?.value);
        const commentaire = document.getElementById("review-comment")?.value.trim();

        if (!nom || !commentaire || !Number.isInteger(note) || note < 1 || note > 5) {
            alert("Veuillez remplir correctement tous les champs.");
            return;
        }

        try {
            await addDoc(collection(db, "avis-clients"), {
                nom,
                note,
                commentaire,
                statut: "en_attente",
date: new Date()
            });

            alert("Merci ! Votre avis sera publié après validation.");

            formulaireAvis.reset();

        } catch (erreur) {
            console.error("Erreur lors de l'envoi de l'avis :", erreur);
            alert("Impossible d'envoyer votre avis.");
        }
    });
}



// Afficher uniquement les avis approuvés aux visiteurs
async function afficherAvisClients() {
    const conteneur = document.getElementById("reviews-list");

    if (!conteneur) return;

    try {
        const requete = query(
            collection(db, "avis-clients"),
            where("statut", "==", "approuve")
        );

        const resultat = await getDocs(requete);

        const avis = resultat.docs.map(documentFirebase => ({
            id: documentFirebase.id,
            ...documentFirebase.data()
        }));

        if (avis.length === 0) {
            conteneur.innerHTML = "<p>Aucun avis publié pour le moment.</p>";
            return;
        }

        conteneur.innerHTML = avis.map(avis => `
            <div class="review-card">
                <h3>${avis.nom}</h3>
                <p>${"⭐".repeat(avis.note)}</p>
                <p>${avis.commentaire}</p>
            </div>
        `).join("");

    } catch (erreur) {
        console.error("Erreur de chargement des avis :", erreur);
        conteneur.innerHTML = "<p>Impossible de charger les avis.</p>";
    }
}


// Afficher tous les avis dans l'administration
async function afficherAvisAdmin() {
    const conteneur = document.getElementById("admin-reviews-list");

    if (!conteneur) return;

    if (!auth.currentUser || auth.currentUser.email !== adminEmail) {
        conteneur.innerHTML = "<p>Accès administrateur nécessaire.</p>";
        return;
    }

    try {
        const resultat = await getDocs(collection(db, "avis-clients"));

        const avis = resultat.docs.map(documentFirebase => ({
            id: documentFirebase.id,
            ...documentFirebase.data()
        }));

        if (avis.length === 0) {
            conteneur.innerHTML = "<p>Aucun avis reçu.</p>";
            return;
        }

        conteneur.innerHTML = avis.map(avis => `
            <div class="review-card">
                <h3>${avis.nom}</h3>
                <p>Note : ${avis.note}/5</p>
                <p>${avis.commentaire}</p>
                <p>Statut : ${avis.statut === "approuve" ? "Publié" : "En attente"}</p>

                ${avis.statut !== "approuve" ? `
                    <button onclick="approuverAvis('${avis.id}')">
                        Approuver
                    </button>
                ` : ""}

                <button onclick="supprimerAvis('${avis.id}')">
                    Supprimer
                </button>
            </div>
        `).join("");

    } catch (erreur) {
        console.error("Erreur des avis admin :", erreur);
        conteneur.innerHTML = "<p>Impossible de charger les avis.</p>";
    }
}

window.approuverAvis = approuverAvis;
window.supprimerAvis = supprimerAvis;
// Approuver un avis
async function approuverAvis(id) {
    if (!auth.currentUser || auth.currentUser.email !== adminEmail) {
        alert("Accès administrateur nécessaire.");
        return;
    }

    try {
        await updateDoc(doc(db, "avis-clients", id), {
            statut: "approuve"
        });

        await afficherAvisAdmin();
        await afficherAvisClients();

    } catch (erreur) {
        console.error(erreur);
        alert("Impossible d'approuver cet avis.");
    }
}


// Supprimer un avis
async function supprimerAvis(id) {
    if (!auth.currentUser || auth.currentUser.email !== adminEmail) {
        alert("Accès administrateur nécessaire.");
        return;
    }

    if (!confirm("Supprimer définitivement cet avis ?")) return;

    try {
        await deleteDoc(doc(db, "avis-clients", id));

        await afficherAvisAdmin();
        await afficherAvisClients();

    } catch (erreur) {
        console.error(erreur);
        alert("Impossible de supprimer cet avis.");
    }
}
// Charger les produits de la boutique
afficherProduits();
document.getElementById("sort-products")
    ?.addEventListener("change", () => {
        afficherProduits();
    });
    document.getElementById("filter-category")
    ?.addEventListener("change", () => {
        afficherProduits();
    });
    // ==========================================
// MODE CLAIR / SOMBRE / AUTOMATIQUE
// ==========================================

const boutonTheme = document.getElementById("theme-toggle");

const preferenceSysteme = window.matchMedia(
    "(prefers-color-scheme: dark)"
);

let themeChoisi = localStorage.getItem("hsk-theme") || "auto";

function appliquerTheme() {

    const sombre =
        themeChoisi === "auto"
            ? preferenceSysteme.matches
            : themeChoisi === "dark";

    document.documentElement.classList.toggle(
        "dark-mode", sombre
    );

    if (boutonTheme) {
        boutonTheme.textContent =
            themeChoisi === "auto" ? "⚙️" :
            themeChoisi === "dark" ? "☀️" : "🌙";

        boutonTheme.title = "Mode : " + themeChoisi;
    }
}

if (boutonTheme) {

    boutonTheme.addEventListener("click", () => {

        if (themeChoisi === "auto") {
            themeChoisi = "dark";
        } else if (themeChoisi === "dark") {
            themeChoisi = "light";
        } else {
            themeChoisi = "auto";
        }

        localStorage.setItem("hsk-theme", themeChoisi);

        appliquerTheme();
    });
}

preferenceSysteme.addEventListener("change", appliquerTheme);

appliquerTheme();

// ==========================================
// BOUTON RETOUR EN HAUT
// ==========================================

const boutonHaut = document.createElement("button");

boutonHaut.id = "back-to-top";
boutonHaut.type = "button";
boutonHaut.textContent = "↑";
boutonHaut.setAttribute("aria-label", "Retour en haut");

document.body.appendChild(boutonHaut);

window.addEventListener("scroll", () => {
    boutonHaut.classList.toggle(
        "visible", window.scrollY > 400
    );
});

boutonHaut.addEventListener("click", () => {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});
// ==========================================
// GESTION DES LANGUES
// ==========================================

const selectLangue = document.getElementById("language");

function changerLangue(langue) {

    document.documentElement.lang = langue;

    document.querySelectorAll("[data-fr]").forEach(element => {

        const traduction = element.getAttribute("data-" + langue);

        if (traduction !== null) {
            element.textContent = traduction;
        }

    });
        document.querySelectorAll("[data-placeholder-fr]").forEach(element => {

        const traduction = element.getAttribute(
            "data-placeholder-" + langue
        );

        if (traduction !== null) {
            element.placeholder = traduction;
        }

    });

    localStorage.setItem("hsk-langue", langue);
}

if (selectLangue) {

    selectLangue.value =
        localStorage.getItem("hsk-langue") || "fr";

    changerLangue(selectLangue.value);

    selectLangue.addEventListener("change", () => {
        changerLangue(selectLangue.value);
    });

}


// ==========================================
// RECHERCHE AUTOMATIQUE DU PRODUIT
// ==========================================

async function rechercherProduitHSK(code) {
    console.log("Recherche HSK lancée :", code);

    const resultat = document.getElementById("barcode-result");

    resultat.textContent = "🔍 Recherche dans la boutique HSK...";

    try {
        // 1. RECHERCHE DANS FIREBASE
        const rechercheFirebase = query(
            collection(db, "produits"),
            where("codeBarres", "==", String(code).trim())
        );

        const produitsFirebase = await getDocs(rechercheFirebase);

        if (!produitsFirebase.empty) {
            const produit = normaliserProduit(
                produitsFirebase.docs[0]
            );

            document.getElementById("product-name").value = produit.nom;
            document.getElementById("product-price").value = produit.prix;
            document.getElementById("product-image").value = produit.image;
            document.getElementById("product-description").value =
                produit.description;

            resultat.textContent =
                "✅ Produit retrouvé dans ta boutique HSK !";

            return;
        }

        // 2. SI ABSENT, RECHERCHE DANS OPEN FOOD FACTS
        resultat.textContent =
            "🔍 Produit absent de HSK. Recherche sur Open Food Facts...";

        const reponse = await fetch(
            "https://world.openfoodfacts.org/api/v2/product/" +
            encodeURIComponent(code) +
            ".json?fields=product_name,brands,image_front_url"
        );

        if (reponse.status === 404) {
            resultat.textContent =
                "⚠️ Produit non trouvé. Remplis les informations manuellement.";
            return;
        }

        if (!reponse.ok) {
            throw new Error("Erreur de connexion au serveur");
        }

        const donnees = await reponse.json();

        if (donnees.status !== 1 || !donnees.product) {
            resultat.textContent =
                "⚠️ Produit non trouvé. Remplis les informations manuellement.";
            return;
        }

        const produit = donnees.product;

        document.getElementById("product-name").value =
            produit.product_name || "";

        document.getElementById("product-image").value =
            produit.image_front_url || "";

        document.getElementById("product-description").value =
            produit.brands ? "Marque : " + produit.brands : "";

        resultat.textContent =
            "✅ Produit trouvé sur Open Food Facts ! Vérifie les informations.";

    } catch (erreur) {
        console.error("Erreur recherche produit :", erreur);

        resultat.textContent =
            "❌ Recherche impossible. Vérifie ta connexion Internet.";
    }
}
let scannerHSK = null;

document.getElementById("scan-barcode")
  ?.addEventListener("click", async () => {

    const lecteur = document.getElementById("barcode-reader");
    const resultat = document.getElementById("barcode-result");

    if (!lecteur || !resultat) {
      console.error("Éléments HTML du scanner introuvables.");
      return;
    }

    resultat.textContent = "📷 Ouverture de la caméra...";
    lecteur.style.display = "block";

    try {
      scannerHSK = new Html5Qrcode("barcode-reader", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.QR_CODE
        ]
      });

      await scannerHSK.start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: { width: 250, height: 120 }
        },
        async (code) => {

          resultat.textContent = "✅ Code détecté : " + code;

          try {
            await scannerHSK.stop();
            scannerHSK.clear();
            lecteur.style.display = "none";

            console.log("Code scanné :", code);

            await rechercherProduitHSK(code);

          } catch (erreur) {
            console.error("Erreur après détection :", erreur);
            resultat.textContent =
              "❌ Erreur pendant la recherche du produit.";
          }
        }
      );

    } catch (erreur) {
      console.error("Erreur du scanner :", erreur);
      resultat.textContent =
        "❌ Impossible d'ouvrir la caméra.";
    }
  });

// HSK VISUAL SEARCH - Reconnaissance photo
let photoProduitHSK = null;

async function convertirPhotoHSK(fichier) {
    const bitmap = await createImageBitmap(fichier);

    const canvas = document.createElement("canvas");
    const tailleMax = 800;

    const ratio = Math.min(
        1,
        tailleMax / Math.max(bitmap.width, bitmap.height)
    );

    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    bitmap.close();

    return canvas.toDataURL("image/jpeg", 0.7);
}
const champPhotoHSK = document.getElementById("hsk-photo-search");
const resultatPhotoHSK = document.getElementById("hsk-photo-result");

console.log("HSK Visual Search prêt !");

if (typeof window.HSKImagePipeline === "function") {
  console.log("✅ Moteur IA HSK chargé !");
} else {
  console.warn("⚠️ Moteur IA HSK pas encore disponible.");
}
let hskModeleImage = null;

champPhotoHSK?.addEventListener("change", async () => {
    const fichier = champPhotoHSK.files[0];

   if (!fichier) return;
    photoProduitHSK = null;

try {
    photoProduitHSK = await convertirPhotoHSK(fichier);
} catch (erreur) {
    console.error("Erreur photo :", erreur);
    resultatPhotoHSK.textContent = "❌ Impossible de lire la photo.";
    return;
}

// Aperçu de la photo sélectionnée
let apercu = document.getElementById("hsk-photo-preview");

if (!apercu) {
    apercu = document.createElement("img");
    apercu.id = "hsk-photo-preview";
    apercu.style.maxWidth = "200px";
    apercu.style.borderRadius = "12px";
    apercu.style.margin = "10px auto";
    apercu.style.display = "block";

 if (resultatPhotoHSK) {
    resultatPhotoHSK.insertAdjacentElement("afterend", apercu);
} else {
    champPhotoHSK.insertAdjacentElement("afterend", apercu);
}

} // Fermeture de if (!apercu)

if (apercu.dataset.url) {
    URL.revokeObjectURL(apercu.dataset.url);
}

const urlApercu = URL.createObjectURL(fichier);
apercu.dataset.url = urlApercu;
apercu.src = urlApercu;

try {
        resultatPhotoHSK.textContent =
            "⏳ Chargement du moteur de reconnaissance...";

        if (!hskModeleImage) {
            hskModeleImage = await window.HSKImagePipeline(
                "zero-shot-image-classification",
                "Xenova/clip-vit-base-patch32"
            );
        }

        resultatPhotoHSK.textContent =
            "🔍 Analyse de ta photo en cours...";

        const imageURL = URL.createObjectURL(fichier);
const resultats = await hskModeleImage(imageURL, [
    "smartphone",
    "laptop computer",
    "shirt",
    "dress",
    "shoes",
    "handbag",
    "watch",
    "headphones",
    "perfume bottle",
    "book",
    "Chinese language textbook",
    "school textbook",
    "notebook",
    "other consumer product"
]);
        URL.revokeObjectURL(imageURL);

       const meilleurResultat = resultats[0];

// Traduction des catégories en français
const nomsProduits = {
    "smartphone": "Smartphone",
    "laptop computer": "Ordinateur portable",
    "shirt": "Chemise",
    "dress": "Robe",
    "shoes": "Chaussures",
    "handbag": "Sac à main",
    "watch": "Montre",
    "headphones": "Casque audio",
    "perfume bottle": "Parfum",
    "book": "Livre",
"Chinese language textbook": "Manuel de chinois",
"school textbook": "Livre scolaire",
"notebook": "Cahier",
    "other consumer product": "Autre produit"
};

const nomReconnu =
    nomsProduits[meilleurResultat.label] ||
    meilleurResultat.label;

const classementHSK = {
    "smartphone": ["Téléphones", "Autres"],
    "laptop computer": ["Informatique", "Ordinateurs portables"],
    "shirt": ["Vêtements", "Autres"],
    "dress": ["Vêtements", "Femme"],
    "shoes": ["Chaussures", "Autres"],
    "handbag": ["Sacs et accessoires", "Sacs à main"],
    "watch": ["Sacs et accessoires", "Montres"],
    "headphones": ["Électronique", "Casques audio"],
    "perfume bottle": ["Beauté", "Parfums"],
    "book": ["Livres et fournitures", "Autres"],
    "Chinese language textbook": ["Livres et fournitures", "Autres"],
    "school textbook": ["Livres et fournitures", "Autres"],
    "notebook": ["Livres et fournitures", "Cahiers"],
    "other consumer product": ["Autres", "Divers"]
};

const [categorie, sousCategorie] =
    classementHSK[meilleurResultat.label] || ["Autres", "Divers"];

// Remplir le nom
document.getElementById("product-name").value = nomReconnu;

// Remplir la catégorie
categorieHSK.value = categorie;
remplirSousCategoriesHSK();

// Remplir la sous-catégorie
sousCategorieHSK.value = sousCategorie;

// Remplir la description
document.getElementById("product-description").value =
    nomReconnu + " - Disponible chez HSK MULTISERVICES.";
// Afficher le résultat
resultatPhotoHSK.textContent =
    "✅ Produit proposé : " + nomReconnu +
    " (" + (meilleurResultat.score * 100).toFixed(1) +
    "% de confiance). Vérifie les informations.";

} catch (erreur) {
    console.error("Erreur HSK Visual Search :", erreur);

    resultatPhotoHSK.textContent =
        "❌ Impossible d'analyser cette photo.";
}
});
// ==========================================
// HSK - SOUS-CATÉGORIES AUTOMATIQUES
// ==========================================

const sousCategoriesHSK = {
    "Téléphones": [
        "iPhone", "Samsung", "Xiaomi", "Huawei", "Autres"
    ],

    "Informatique": [
        "Ordinateurs portables", "Ordinateurs de bureau",
        "Tablettes", "Imprimantes", "Autres"
    ],

    "Électronique": [
        "Télévisions", "Casques audio", "Chargeurs",
        "Enceintes", "Accessoires", "Autres"
    ],

    "Vêtements": [
        "Homme", "Femme", "Enfant", "Autres"
    ],

    "Chaussures": [
        "Homme", "Femme", "Enfant", "Autres"
    ],

    "Sacs et accessoires": [
        "Sacs à main", "Sacs à dos", "Montres",
        "Bijoux", "Autres"
    ],

    "Beauté": [
        "Parfums", "Maquillage", "Soins", "Autres"
    ],

    "Maison": [
        "Meubles", "Décoration", "Literie", "Autres"
    ],

    "Cuisine": [
        "Ustensiles", "Appareils de cuisine", "Autres"
    ],

    "Livres et fournitures": [
        "HSK 1", "HSK 2", "HSK 3",
        "HSK 4", "HSK 5", "HSK 6",
        "Romans", "Cahiers", "Autres"
    ],

    "Sport": [
        "Équipements", "Vêtements de sport", "Autres"
    ],

    "Automobile": [
        "Pièces détachées", "Accessoires", "Autres"
    ],

    "Jouets et enfants": [
        "Jouets", "Vêtements enfants", "Autres"
    ],

    "Autres": [
        "Divers"
    ]
};

const categorieHSK = document.getElementById("product-category");
const sousCategorieHSK = document.getElementById("product-subcategory");

function remplirSousCategoriesHSK() {
    if (!categorieHSK || !sousCategorieHSK) return;

    sousCategorieHSK.innerHTML =
        '<option value="">Choisir une sous-catégorie</option>';

    const choix = sousCategoriesHSK[categorieHSK.value] || [];

    choix.forEach(function (nom) {
        const option = document.createElement("option");
        option.value = nom;
        option.textContent = nom;
        sousCategorieHSK.appendChild(option);
    });
}

if (categorieHSK && sousCategorieHSK) {
    categorieHSK.addEventListener("change", remplirSousCategoriesHSK);
    remplirSousCategoriesHSK();
}
