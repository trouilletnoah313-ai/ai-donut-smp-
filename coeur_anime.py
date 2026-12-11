import time
import math

ROUGE_VIF = "\033[91m"
ROSE = "\033[95m"
BLANC_GRAS = "\033[1;97m"
RESET = "\033[0m"
EFFACER_ECRAN = "\033[2J\033[H"
CACHER_CURSEUR = "\033[?25l"
MONTRER_CURSEUR = "\033[?25h"

texte = "LOVO BRITANY"
largeur = 76
hauteur = 34

# Facteurs d'échelle pour simuler un battement (repos -> contraction -> relâchement)
battements = [
    (1.00, ROUGE_VIF),
    (1.12, ROSE),
    (1.03, ROUGE_VIF),
    (1.16, ROSE),
    (1.00, ROUGE_VIF),
    (0.98, ROUGE_VIF),
]

print(CACHER_CURSEUR, end="")

try:
    frame = 0
    while True:
        echelle, couleur = battements[frame % len(battements)]
        sortie = [EFFACER_ECRAN]

        for y in range(hauteur // 2, -hauteur // 2, -1):
            # Ligne centrale pour afficher le texte
            if y == 2:
                # Calcul de la largeur du cœur à y=2 pour bien encadrer le texte
                ny = y / ((hauteur / 2.7) * echelle)
                demi_largeur_coeur = 0
                for x in range(0, largeur // 2):
                    nx = x / ((largeur / 3.1) * echelle)
                    if (nx**2 + ny**2 - 1)**3 - (nx**2) * (ny**3) <= 0:
                        demi_largeur_coeur = x

                espace_total_coeur = demi_largeur_coeur * 2
                texte_formate = f"  {texte}  "
                if espace_total_coeur > len(texte_formate):
                    cote = (espace_total_coeur - len(texte_formate)) // 2
                    marge_gauche = (largeur // 2) - demi_largeur_coeur
                    ligne_texte = (
                        " " * marge_gauche
                        + f"{couleur}{'♥' * cote}{RESET}"
                        + f"{BLANC_GRAS}{texte_formate}{RESET}"
                        + f"{couleur}{'♥' * cote}{RESET}"
                    )
                    sortie.append(ligne_texte)
                    continue

            ligne = []
            for x in range(-largeur // 2, largeur // 2):
                nx = x / ((largeur / 3.1) * echelle)
                ny = y / ((hauteur / 2.7) * echelle)

                if (nx**2 + ny**2 - 1)**3 - (nx**2) * (ny**3) <= 0:
                    ligne.append(f"{couleur}♥{RESET}")
                else:
                    ligne.append(" ")
            sortie.append("".join(ligne))

        print("\n".join(sortie))
        time.sleep(0.18 if echelle > 1.05 else 0.25)
        frame += 1

except KeyboardInterrupt:
    print(MONTRER_CURSEUR + RESET + "\nAnimation arrêtée.")
