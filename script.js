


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
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


// Configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAB8WEjaciZ9efDtQIreo1JY38P2aXuQGQ",
  authDomain: "hsk-multiservices.firebaseapp.com",
  projectId: "hsk-multiservices",
  storageBucket: "hsk-multiservices.firebasestorage.app",
  messagingSenderId: "480812002063",
  appId: "1:480812002063:web:1fe5d50faf1fd82dd6ec7a",
  measurementId: "G-TG4E6CKR47"
};

/// Initialisation
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Numéro WhatsApp de HSK MULTISERVICES
const whatsapp = "224627442147";


// Produits et panier
let produitsDisponibles = [];
let panier = [];

const normaliser = texte =>
  String(texte || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

function afficherPanier() {
  let zone = document.getElementById("cart-container");

  if (!zone) {
    zone = document.createElement("div");
    zone.id = "cart-container";
    document.getElementById("products-list")
      .before(zone);
  }

  zone.replaceChildren();

  const titre = document.createElement("h3");
  titre.textContent = "🛒 Mon panier (" + panier.reduce((s, p) => s + p.quantite, 0) + ")";
  zone.appendChild(titre);

  let total = 0;

  panier.forEach((item, index) => {
    total += item.prixNumerique * item.quantite;

    const ligne = document.createElement("p");
    ligne.textContent =
      item.nom + " × " + item.quantite +
      " — " + (item.prixNumerique * item.quantite).toLocaleString("fr-FR") + " GNF ";

    const retirer = document.createElement("button");
    retirer.textContent = "Retirer";
    retirer.onclick = () => {
      panier.splice(index, 1);
      afficherPanier();
    };

    ligne.appendChild(retirer);
    zone.appendChild(ligne);
  });

  const montant = document.createElement("p");
  montant.textContent =
    "Total : " + total.toLocaleString("fr-FR") + " GNF";
  zone.appendChild(montant);

  const commander = document.createElement("button");
  commander.textContent = "Valider ma commande sur WhatsApp";
  commander.disabled = panier.length === 0;

  commander.onclick = () => {
    const details = panier.map(p =>
      p.nom + " × " + p.quantite
    ).join("\n");

    const message =
      "Bonjour HSK MULTISERVICES !\n\n" +
      "Je souhaite commander :\n" + details +
      "\n\nTotal : " + total.toLocaleString("fr-FR") +
      " GNF\n\nMerci !";

    window.open(
      "https://wa.me/" + whatsapp +
      "?text=" + encodeURIComponent(message),
      "_blank"
    );
  };

  zone.appendChild(commander);
}

 // Affichage des produits
async function afficherProduits() {
  const liste = document.getElementById("products-list");
  if (!liste) return;

  liste.textContent = "Chargement des produits...";

  try {
    const resultat = await getDocs(collection(db, "produits"));

    produitsDisponibles = resultat.docs.map(documentProduit => ({
      id: documentProduit.id,
      ...documentProduit.data()
    }));

    const recherche = document.getElementById("search-product");
    const filtre = document.getElementById("filter-category");

    function afficherListe() {
      liste.replaceChildren();

      const mot = normaliser(recherche?.value || "");
      const categorieChoisie = normaliser(filtre?.value || "all");

      const produitsFiltres = produitsDisponibles.filter(p => {
        const nom = p.nom || p.name || p.titre || "Produit";
        const categorie = p.categorie || p.category || "";

        return normaliser(nom).includes(mot) &&
          (categorieChoisie === "all" ||
           normaliser(categorie) === categorieChoisie);
      });

      if (produitsFiltres.length === 0) {
        liste.textContent = "Aucun produit disponible.";
        return;
      }

produitsFiltres.sort((a, b) => {
  const ordre = {
    "Promotion": 1,
    "Populaire": 2
  };

  return (ordre[a.badge] || 3) - (ordre[b.badge] || 3);
});

produitsFiltres.forEach(produit => {

  const nom = produit.nom || produit.name || produit.titre || "Produit";
  const prix = produit.prix ?? produit.price ?? "";
  const description = produit.description || "";
  const image = produit.image || produit.photo || "";
  const categorie = produit.categorie || produit.category || "";

  const prixNumerique = Number(
    String(prix).replace(/[^\d]/g, "")
  ) || 0;

  const carte = document.createElement("div");
  carte.className = "product-card";

 const badgeTexte = produit.badge || "";

if (badgeTexte) {
  const badge = document.createElement("span");
  badge.textContent = badgeTexte;
  badge.className = "product-badge";

  if (badgeTexte === "Populaire") {
    badge.classList.add("populaire");
  }

  if (badgeTexte === "Promotion") {
    badge.classList.add("promotion");
  }

  carte.appendChild(badge);
}

        if (image) {
          const photo = document.createElement("img");
          photo.src = image;
          photo.alt = nom;
          photo.loading = "lazy";
          photo.style.width = "100%";
          photo.style.height = "220px";
          photo.style.objectFit = "contain";
          photo.onerror = () => photo.style.display = "none";
          carte.appendChild(photo);
        }

        const titre = document.createElement("h3");
        titre.textContent = nom;
        carte.appendChild(titre);

        const cat = document.createElement("p");
        cat.textContent = categorie;
        carte.appendChild(cat);

        const desc = document.createElement("p");
        desc.textContent = description;
        carte.appendChild(desc);

        const tarif = document.createElement("p");
        tarif.textContent = prix !== ""
          ? "Prix : " + prix + " GNF"
          : "Prix sur demande";
        carte.appendChild(tarif);

        const bouton = document.createElement("button");
        bouton.textContent = "Ajouter au panier";

        bouton.onclick = () => {
          const existant = panier.find(p => p.id === produit.id);

          if (existant) {
            existant.quantite++;
          } else {
            panier.push({
              id: produit.id,
              nom,
              prixNumerique,
              quantite: 1
            });
          }

          afficherPanier();
        };

carte.appendChild(bouton);

// Bouton pour voir les détails
const details = document.createElement("button");
details.textContent = "Voir les détails";
details.onclick = () => {
  const ancienneFenetre = document.querySelector(".product-modal-overlay");
  if (ancienneFenetre) ancienneFenetre.remove();

  const overlay = document.createElement("div");
  overlay.className = "product-modal-overlay";
  overlay.style.display = "flex";

  const fenetre = document.createElement("div");
  fenetre.className = "product-modal";

  const fermer = document.createElement("button");
  fermer.className = "close-modal";
  fermer.textContent = "×";
  fermer.onclick = () => overlay.remove();
  fenetre.appendChild(fermer);

const fermerAvecEchap = (e) => {
  if (e.key === "Escape") {
    overlay.remove();
    document.removeEventListener("keydown", fermerAvecEchap);
  }
};

document.addEventListener("keydown", fermerAvecEchap);

 
if (image) {
  const grandePhoto = document.createElement("img");
  grandePhoto.src = image;
  grandePhoto.alt = nom;
  fenetre.appendChild(grandePhoto);
} else {
  const photoManquante = document.createElement("div");
  photoManquante.textContent = "Photo bientôt disponible";
  photoManquante.style.background = "#f4f8fc";
  photoManquante.style.padding = "70px 15px";
  photoManquante.style.textAlign = "center";
  photoManquante.style.color = "#123b63";
  photoManquante.style.borderRadius = "12px";
  fenetre.appendChild(photoManquante);
}


  const titreDetail = document.createElement("h2");
  titreDetail.textContent = nom;
  fenetre.appendChild(titreDetail);

  const categorieDetail = document.createElement("p");
  categorieDetail.textContent = "Catégorie : " + categorie;
  fenetre.appendChild(categorieDetail);

  const descriptionDetail = document.createElement("p");
  descriptionDetail.textContent = description;
  fenetre.appendChild(descriptionDetail);

  const prixDetail = document.createElement("p");
  prixDetail.textContent = prix !== ""
    ? "Prix : " + prix + " GNF"
    : "Prix sur demande";
  fenetre.appendChild(prixDetail);

  const commander = document.createElement("button");
  commander.textContent = "Commander sur WhatsApp";
  commander.onclick = () => {
    const message = "Bonjour HSK MULTISERVICES, je souhaite commander : " +
      nom + ". Prix : " + prix + " GNF.";
    window.open(
      "https://wa.me/224627442147?text=" + encodeURIComponent(message),
      "_blank"
    );
  };
  fenetre.appendChild(commander);

const ajouterPanier = document.createElement("button");
ajouterPanier.textContent = "Ajouter au panier";

ajouterPanier.onclick = () => {
  const existant = panier.find(p => p.id === produit.id);

  if (existant) {
    existant.quantite++;
  } else {
    panier.push({
      id: produit.id,
      nom,
      prixNumerique,
      quantite: 1
    });
  }

  afficherPanier();
  overlay.remove();
};

fenetre.appendChild(ajouterPanier);

  overlay.appendChild(fenetre);
  overlay.onclick = (e) => {
    if (e.target === overlay) overlay.remove();
  };

  document.body.appendChild(overlay);
};

carte.appendChild(details);
liste.appendChild(carte);

      });
    }

    if (recherche && !recherche.dataset.active) {
      recherche.addEventListener("input", afficherListe);
      recherche.dataset.active = "true";
    }

    if (filtre && !filtre.dataset.active) {
      filtre.addEventListener("change", afficherListe);
      filtre.dataset.active = "true";
    }

    afficherListe();
    afficherPanier();

  } catch (erreur) {
    console.error("Erreur Firebase :", erreur);
    liste.textContent = "Impossible de charger les produits.";
  }
}

afficherProduits();

const adminEmail = "ac2855153@gmail.com";

  
// Afficher et gérer les produits dans l'administration
async function afficherProduitsAdmin() {
  const zone = document.getElementById("admin-products-list");
  if (!zone) return;

  zone.textContent = "Chargement des produits...";

  try {
    const resultat = await getDocs(collection(db, "produits"));
    zone.replaceChildren();

    resultat.docs.forEach(documentProduit => {
      const produit = documentProduit.data();
      const id = documentProduit.id;

      const ligne = document.createElement("div");
      ligne.style.border = "1px solid #ccc";
      ligne.style.padding = "10px";
      ligne.style.margin = "10px 0";

      const nom = document.createElement("p");
      nom.textContent = produit.nom || "Produit sans nom";

      const prix = document.createElement("p");
      prix.textContent = "Prix : " + (produit.prix || 0) + " GNF";

      const modifier = document.createElement("button");
      modifier.textContent = "Modifier";

      modifier.onclick = async () => {
        const nouveauNom = prompt("Nouveau nom :", produit.nom || "");
        if (nouveauNom === null || !nouveauNom.trim()) return;

        const nouvelleCategorie = prompt("Nouvelle catégorie :", produit.categorie || "");
        if (nouvelleCategorie === null) return;

        const nouvelleDescription = prompt("Nouvelle description :", produit.description || "");
        if (nouvelleDescription === null) return;

      
const nouveauPrix = prompt("Nouveau prix en GNF :", produit.prix || 0);

if (nouveauPrix === null || nouveauPrix.trim() === "" ||
    !Number.isFinite(Number(nouveauPrix)) || Number(nouveauPrix) < 0) {
  alert("Prix invalide.");
  return;
}

const nouveauBadge = prompt(
  "Nouveau badge : Nouveau, Populaire, Promotion ou laisser vide :",
  produit.badge || ""
);

if (nouveauBadge === null) return;

        try {
          await updateDoc(doc(db, "produits", id), {
            nom: nouveauNom.trim(),
            categorie: nouvelleCategorie.trim(),
           badge: nouveauBadge.trim(),
            description: nouvelleDescription.trim(),
            prix: Number(nouveauPrix)
          });

          alert("Produit modifié avec succès !");
          await afficherProduitsAdmin();
          await afficherProduits();
        } catch (erreur) {
          console.error(erreur);
          alert("Erreur lors de la modification.");
        }
      };

      const supprimer = document.createElement("button");
      supprimer.textContent = "Supprimer";

      supprimer.onclick = async () => {
        if (!confirm("Veux-tu vraiment supprimer ce produit ?")) return;

        try {
          await deleteDoc(doc(db, "produits", id));
          alert("Produit supprimé avec succès !");
          await afficherProduitsAdmin();
          await afficherProduits();
        } catch (erreur) {
          console.error(erreur);
          alert("Erreur lors de la suppression.");
        }
      };

      ligne.appendChild(nom);
      ligne.appendChild(prix);
      ligne.appendChild(modifier);
      ligne.appendChild(supprimer);
      zone.appendChild(ligne);
    });

  } catch (erreur) {
    console.error(erreur);
    zone.textContent = "Erreur de chargement des produits.";
  }
}

const loginButton = document.getElementById("admin-login-button");
const logoutButton = document.getElementById("admin-logout-button");
const adminMessage = document.getElementById("admin-message");


loginButton.addEventListener("click", async () => {
  const email = document.getElementById("admin-email").value.trim();
  const password = document.getElementById("admin-password").value;

  try {
    await setPersistence(auth, browserSessionPersistence);

    const resultat = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (resultat.user.email !== adminEmail) {
      await signOut(auth);
      adminMessage.textContent = "Accès réservé à l'administrateur.";
      return;
    }

    adminMessage.textContent = "Connexion réussie !";

  } catch (erreur) {
    adminMessage.textContent = "Erreur : vérifie ton e-mail et ton mot de passe.";
    console.error(erreur);
  }
});


// Vérifier la connexion administrateur
onAuthStateChanged(auth, utilisateur => {
  const estAdmin = utilisateur &&
    utilisateur.email === adminEmail;

  loginButton.hidden = !!estAdmin;
  logoutButton.hidden = !estAdmin;

  document.getElementById("admin-email").hidden = !!estAdmin;
  document.getElementById("admin-password").hidden = !!estAdmin;

  document.getElementById("admin-panel").hidden = !estAdmin;
if (estAdmin) {
  afficherProduitsAdmin();
  afficherAvisAdmin();
}
});

// Ajouter un produit dans Firebase
document.getElementById("product-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const message = document.getElementById("product-message");
  const bouton = document.querySelector(
    '#product-form button[type="submit"]'
  );

  if (
    !auth.currentUser ||
    auth.currentUser.email !== "ac2855153@gmail.com"
  ) {
    message.textContent = "Accès refusé.";
    return;
  }

  
const produit = {
  nom: document.getElementById("product-name").value.trim(),
  categorie: document.getElementById("product-category").value.trim(),
  badge: document.getElementById("product-badge").value,
  description: document.getElementById("product-description").value.trim(),
  prix: Number(document.getElementById("product-price").value),
  image: document.getElementById("product-image").value.trim()
};


  bouton.disabled = true;
  bouton.textContent = "Enregistrement...";
  message.textContent = "";

  try {
    await addDoc(collection(db, "produits"), produit);

    message.textContent = "Produit ajouté avec succès !";
    document.getElementById("product-form").reset();

    await afficherProduits();

  } catch (erreur) {
    console.error("Erreur Firebase :", erreur);
    message.textContent = "Erreur lors de l'ajout du produit.";

  } finally {
    bouton.disabled = false;
    bouton.textContent = "Ajouter le produit";
  }
});
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  adminMessage.textContent = "Déconnexion réussie.";
});

// ===== AVIS DES CLIENTS HSK =====

const reviewForm = document.getElementById("review-form");
const reviewsList = document.getElementById("reviews-list");

// Afficher les avis enregistrés
async function afficherAvis() {
  if (!reviewsList) return;

  reviewsList.textContent = "Chargement des avis...";

  try {
  const avisApprouves = query(
  collection(db, "avis-clients"),
  where("statut", "==", "approuve")
);
const resultat = await getDocs(avisApprouves);

    reviewsList.replaceChildren();

    if (resultat.empty) {
      reviewsList.textContent = "Soyez le premier à laisser un avis !";
      return;
    }

    resultat.forEach(documentAvis => {
      const avis = documentAvis.data();

      const carte = document.createElement("div");
      carte.className = "review-card";

      const nom = document.createElement("h3");
      nom.textContent = avis.nom;

      const etoiles = document.createElement("p");
      etoiles.textContent = "★".repeat(avis.note) + "☆".repeat(5 - avis.note);

      const commentaire = document.createElement("p");
      commentaire.textContent = avis.commentaire;

      carte.append(nom, etoiles, commentaire);
      reviewsList.appendChild(carte);
    });

  } catch (erreur) {
    console.error("Erreur avis :", erreur);
    reviewsList.textContent = "Impossible de charger les avis.";
  }
}


// Enregistrer un nouvel avis
if (reviewForm) {
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nom = document.getElementById("review-name").value.trim();
    const note = Number(document.getElementById("review-rating").value);
    const commentaire = document.getElementById("review-comment").value.trim();

    if (!nom || !commentaire || note < 1 || note > 5) {
      alert("Merci de remplir correctement tous les champs.");
      return;
    }

    try {
      await addDoc(collection(db, "avis-clients"), {
        nom,
        note,
        commentaire,
        date: new Date().toISOString(),
        statut: "en_attente"
      });

      alert("Merci ! Votre avis sera publié après validation.");
      reviewForm.reset();

    } catch (erreur) {
      console.error("Erreur enregistrement :", erreur);
      alert("Impossible d'enregistrer votre avis.");
    }
  });
}

afficherAvis();
// Gérer les avis en attente dans l'administration
async function afficherAvisAdmin() {
  const liste = document.getElementById("admin-reviews-list");
  if (!liste) return;

  liste.textContent = "Chargement des avis en attente...";

  try {
    const avisEnAttente = query(
      collection(db, "avis-clients"),
      where("statut", "==", "en_attente")
    );

    const resultat = await getDocs(avisEnAttente);
    liste.replaceChildren();

    if (resultat.empty) {
      liste.textContent = "Aucun avis en attente.";
      return;
    }

    resultat.forEach(documentAvis => {
      const avis = documentAvis.data();
      const carte = document.createElement("div");

      const nom = document.createElement("h3");
      nom.textContent = avis.nom;

      const commentaire = document.createElement("p");
      commentaire.textContent = avis.commentaire;

      const bouton = document.createElement("button");
      bouton.textContent = "Approuver";

      bouton.addEventListener("click", async () => {
        try {
          await updateDoc(
            doc(db, "avis-clients", documentAvis.id),
            { statut: "approuve" }
          );

          await afficherAvisAdmin();
          await afficherAvis();
        } catch (erreur) {
          console.error(erreur);
          alert("Impossible d'approuver cet avis.");
        }
      });

      const supprimer = document.createElement("button");
supprimer.textContent = "Supprimer";

supprimer.addEventListener("click", async () => {
  if (!confirm("Voulez-vous vraiment supprimer cet avis ?")) return;

  try {
    await deleteDoc(doc(db, "avis-clients", documentAvis.id));
    await afficherAvisAdmin();
  } catch (erreur) {
    console.error(erreur);
    alert("Impossible de supprimer cet avis.");
  }
});

carte.append(nom, commentaire, bouton, supprimer);
      liste.appendChild(carte);
    });

  } catch (erreur) {
    console.error("Erreur avis administrateur :", erreur);
    liste.textContent = "Impossible de charger les avis.";
  }
}
