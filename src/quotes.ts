import { useEffect, useState } from 'react'

/** Phrases d'œuvres identifiées et proverbes, une par jour, dans l'ordre. */
export const QUOTES = [
  'Il faut cultiver notre jardin. — Voltaire, Candide',
  'Petit à petit, l’oiseau fait son nid. — Proverbe',
  'Le vent se lève !… Il faut tenter de vivre ! — Paul Valéry, Le Cimetière marin',
  'Rien ne sert de courir ; il faut partir à point. — La Fontaine, Le Lièvre et la Tortue',
  'Ceux qui vivent, ce sont ceux qui luttent. — Victor Hugo, Les Châtiments',
  'La vraie générosité envers l’avenir consiste à tout donner au présent. — Albert Camus, L’Homme révolté',
  'C’est en forgeant qu’on devient forgeron. — Proverbe',
  'La plus grande chose du monde, c’est de savoir être à soi. — Montaigne, Essais',
  'Patience et longueur de temps font plus que force ni que rage. — La Fontaine, Le Lion et le Rat',
  'Cueillez dès aujourd’hui les roses de la vie. — Ronsard, Sonnets pour Hélène',
  'Vouloir, c’est pouvoir. — Proverbe',
  'Homme libre, toujours tu chériras la mer ! — Baudelaire, Les Fleurs du mal',
  'Qui veut voyager loin ménage sa monture. — Racine, Les Plaideurs',
  'Travaillez, prenez de la peine : c’est le fonds qui manque le moins. — La Fontaine, Le Laboureur et ses Enfants',
  'À vaincre sans péril, on triomphe sans gloire. — Corneille, Le Cid',
  'Les petits ruisseaux font les grandes rivières. — Proverbe',
  'Le cœur a ses raisons que la raison ne connaît point. — Pascal, Pensées',
  'On ne voit bien qu’avec le cœur. — Saint-Exupéry, Le Petit Prince',
  'Aide-toi, le Ciel t’aidera. — La Fontaine, Le Chartier embourbé',
  'Paris ne s’est pas fait en un jour. — Proverbe',
  'Hâtez-vous lentement, et sans perdre courage. — Boileau, L’Art poétique',
]

function localDate() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Date locale AAAA-MM-JJ, mise à jour si l'application reste ouverte après minuit. */
export function useToday(): string {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const timer = setInterval(() => setToday(localDate()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return today
}

/** Citation du jour, tirée des phrases personnelles (une par ligne) s'il y en a. */
export function quoteOfDay(today: string, custom: string): { text: string; author: string } {
  const own = custom.split('\n').map((line) => line.trim()).filter(Boolean)
  const list = own.length > 0 ? own : QUOTES
  const line = list[Math.floor(Date.parse(today) / 86_400_000) % list.length]
  const cut = line.lastIndexOf(' — ')
  return cut === -1 ? { text: line, author: '' } : { text: line.slice(0, cut), author: line.slice(cut + 3) }
}
