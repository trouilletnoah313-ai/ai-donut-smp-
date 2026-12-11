import math

ROUGE = "\033[91m"
BLANC_GRAS = "\033[1;97m"
RESET = "\033[0m"

texte = "lovo britany"
largeur = 40
hauteur = 20

for y in range(hauteur // 2, -hauteur // 2, -1):
    ligne = ""
    for x in range(-largeur // 2, largeur // 2):
        nx = x / (largeur / 3.2)
        ny = y / (hauteur / 2.8)
        if (nx**2 + ny**2 - 1)**3 - (nx**2) * (ny**3) <= 0:
            ligne += f"{ROUGE}♥{RESET}"
        else:
            ligne += " "

    if y == 1:
        debut = (largeur - len(texte)) // 2
        bord_gauche = f"{ROUGE}{'♥' * max(0, debut - 11)}{RESET}"
        bord_droit = f"{ROUGE}{'♥' * max(0, debut - 11)}{RESET}"
        espaces_gauche = " " * 11
        print(f"{espaces_gauche}{bord_gauche} {BLANC_GRAS}{texte}{RESET} {bord_droit}")
    else:
        print(ligne)
