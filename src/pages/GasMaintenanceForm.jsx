import { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import './GasMaintenanceForm.css';

export const GAS_FORM_PDF = '/formulaires/SRP_Attestation_entretien_chaudiere_gaz_PRO.pdf';

const companyDefaults = {
    Entreprise: 'SRP',
    Telephone: '06 27 68 10 22',
    'Adresse entreprise': '422 route de Digne, La Clède - 04660 Champtercier',
    'Technicien coordonnees': 'Via SRP : 06 27 68 10 22 / srpeurl@gmail.com',
};

const text = (name, label = name, options = {}) => ({ name, label, ...options });
const area = (name, label) => text(name, label, { multiline: true, maxLength: 550 });
const num = (name, label) => text(name, label, { numeric: true, maxLength: 12 });
const steps = [
    { title: 'Client et chaudière', sections: [
        ['Coordonnées', [
            text('Commanditaire', 'Nom du client'), area('Adresse commanditaire', 'Adresse du client'),
            area('Adresse chaudiere', 'Adresse de l’installation'), text('Local chaudiere', 'Local précis (ex. cuisine ou chaufferie)'),
            text('Entreprise'), text('Technicien coordonnees', 'Coordonnées du technicien (ou via SRP)'),
            text('Telephone', 'Téléphone de l’entreprise'), area('Adresse entreprise', 'Adresse de l’entreprise'),
            text('Dernier entretien', 'Dernier entretien (si connu)'), text('Dernier ramonage', 'Dernier ramonage (si connu)'),
        ]],
        ['Chaudière et brûleur', [
            text('Chaudiere marque modele type', 'Marque, modèle et type'), text('Type de gaz', 'Énergie (gaz naturel, propane…)'), text('Evacuation type', 'Évacuation (ex. cheminée B11BS)'),
            num('Puissance chaudiere kW', 'Puissance chaudière (kW)'), text('Mise en service chaudiere', 'Mise en service de la chaudière'),
            text('Numero serie chaudiere', 'N° de série de la chaudière'), text('Bruleur marque modele', 'Brûleur : marque et modèle'),
            num('Puissance bruleur kW', 'Brûleur : puissance (kW)'), text('Mise en service bruleur', 'Brûleur : mise en service'),
            text('Numero serie bruleur', 'Brûleur : n° de série'),
        ]],
    ] },
    { title: 'Contrôles', sections: [
        ['Réseau et régulation', [
            ['Embouement', 'Embouement'], ['Purge', 'Purge d’air', true], ['Pression hydraulique', 'Pression hydraulique'],
            ['Circulateur', 'Circulateur'], ['Vase expansion', 'Vase d’expansion'], ['Isolation reseau', 'Isolation des réseaux', true],
            ['Regulation par piece', 'Régulation par pièce ou zone', true], ['Programmation', 'Programmation horaire', true],
            ['Regulateur', 'Régulateur du générateur'], ['Automatisation tertiaire', 'Automatisation tertiaire', true],
            ['Sondes', 'Sondes de température', true], ['Temperature depart', 'Température de départ', true],
            ['Robinets thermostatiques', 'Robinets thermostatiques', true], ['Coherence programmation', 'Programmation adaptée', true],
        ], [area('Remarques hydraulique', 'Remarques réseau'), area('Remarques regulation', 'Remarques régulation')]],
        ['Chaudière', [
            ['Fonctionnement', 'Bon fonctionnement'], ['Nettoyage raccordement', 'Nettoyage du raccordement', true],
            ['Etat raccordement', 'État du conduit de raccordement'], ['Nettoyage chaudiere', 'Nettoyage chaudière et brûleur'],
            ['Siphon', 'Siphon des condensats', true], ['Debit gaz', 'Vérification / réglage du débit gaz', true],
            ['Circulateur pilote', 'Circulateur piloté par chaudière', true], ['Securites', 'Sécurités du générateur'],
            ['VMC gaz', 'VMC gaz et ses sécurités', true], ['Clapet collectif', 'Clapet et plaque du conduit collectif', true],
            ['Anode', 'Anode et accessoires du ballon', true],
        ]],
    ] },
    { title: 'Mesures et conseils', sections: [
        ['Mesures de sécurité', [
            num('CO ambiant ppm', 'CO ambiant (ppm)'), area('Instruments marque et reference', 'Testeur : marque et référence'),
            num('CO conduit air collectif ppm', 'CO dans l’amenée d’air (si conduit collectif)'),
        ]],
        ['Fumées (seulement si applicable)', [
            num('Temperature fumees C', 'Température des fumées (°C)'), num('Temperature ambiante C', 'Température ambiante (°C)'),
            num('O2 fumees pourcent', 'O₂ fumées (%)'), num('CO2 fumees pourcent', 'CO₂ fumées (%)'),
        ]],
        ['Performances', [
            num('Rendement estime pourcent', 'Rendement évalué (%)'), num('Rendement reference pourcent', 'Rendement de référence (%)'),
            text('Classe energetique estimee', 'Classe énergétique (si applicable)'), num('NOx estimes mg par kWh', 'NOx évalués (mg/kWh)'),
        ]],
        ['Intervention et conseils', [
            area('Defauts et corrections', 'Défauts et corrections effectuées'), area('Conseils usage', 'Conseils d’usage'),
            area('Conseils ameliorations', 'Améliorations de l’installation'), area('Conseil remplacement', 'Conseil de remplacement'),
            text('Date visite', 'Date de la visite', { date: true }), text('Technicien nom', 'Nom du technicien'),
            text('Commanditaire nom', 'Nom du signataire client (facultatif)'),
        ]],
    ] },
];

const choices = [['Realise', 'Fait'], ['Non realise', 'Non fait'], ['Sans objet', 'Sans objet']];

export async function makeGasCertificate(source, values, controls, signatures = []) {
    const pdf = await PDFDocument.load(source);
    const form = pdf.getForm();
    Object.entries(values).forEach(([name, value]) => {
        if (value) form.getTextField(name).setText(name === 'Date visite' ? value.split('-').reverse().join('/') : value);
    });
    Object.entries(controls).forEach(([name, choice]) => {
        if (choice) form.getCheckBox(name + ' - ' + choice).check();
    });
    const signaturePage = pdf.getPages()[2];
    const rawCo = values['CO ambiant ppm']?.trim();
    const co = rawCo ? Number(rawCo.replace(',', '.')) : NaN;
    if (Number.isFinite(co) && co >= 0) {
        const conclusion = co >= 50
            ? "Il y a un danger grave et imminent nécessitant la mise à l’arrêt de la chaudière et la recherche du dysfonctionnement avant remise en service."
            : co >= 10
                ? "Il y a anomalie de fonctionnement nécessitant impérativement des investigations complémentaires concernant le tirage du conduit de fumée et la ventilation du local."
                : 'La situation est normale.';
        form.getTextField('Conclusion CO').setText(conclusion);
    }
    for (const [index, png] of signatures.entries()) {
        if (!png) continue;
        const img = await pdf.embedPng(png);
        const box = img.scaleToFit(196, 30);
        signaturePage.drawImage(img, { x: index === 0 ? 44 : 310, y: 89, ...box });
    }
    return pdf.save();
}

function Signature({ label, onChange }) {
    const canvas = useRef(null);
    const pointer = useRef(null);
    function position(event) {
        const node = canvas.current;
        const rect = node.getBoundingClientRect();
        return [(event.clientX - rect.left) * node.width / rect.width, (event.clientY - rect.top) * node.height / rect.height];
    }
    function finish(event) {
        if (pointer.current !== event.pointerId) return;
        pointer.current = null;
        onChange(canvas.current.toDataURL('image/png'));
    }
    return <div className="srp-gas-signature">
        <p>{label}</p>
        <canvas aria-label={label} width="600" height="96" ref={canvas}
            onPointerDown={(event) => {
                if (pointer.current !== null || event.button !== 0) return;
                pointer.current = event.pointerId;
                event.currentTarget.setPointerCapture(event.pointerId);
                const ctx = canvas.current.getContext('2d');
                const [x, y] = position(event);
                ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#122644';
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y); ctx.stroke();
            }}
            onPointerMove={(event) => {
                if (pointer.current !== event.pointerId) return;
                const ctx = canvas.current.getContext('2d');
                ctx.lineTo(...position(event)); ctx.stroke();
            }}
            onPointerUp={finish} onPointerCancel={finish} />
        <button type="button" onClick={() => {
            const node = canvas.current;
            node.getContext('2d').clearRect(0, 0, node.width, node.height);
            onChange(null);
        }}>Effacer la signature</button>
    </div>;
}

export default function GasMaintenanceForm({ onClose, onPrepareSave }) {
    const [page, setPage] = useState(0);
    const [values, setValues] = useState({});
    const [controls, setControls] = useState({});
    const [signatures, setSignatures] = useState([null, null]);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [exported, setExported] = useState(false);
    const top = useRef(null);
    const heading = useRef(null);
    useEffect(() => { heading.current?.focus(); }, []);
    const dirty = Object.values(values).some(Boolean) || Object.values(controls).some(Boolean) || signatures.some(Boolean);
    const rawCo = values['CO ambiant ppm']?.trim();
    const co = rawCo ? Number(rawCo.replace(',', '.')) : NaN;
    const go = index => { setPage(index); top.current?.scrollIntoView({ block: 'start' }); };
    const close = () => {
        if (!dirty || exported || window.confirm('Fermer sans télécharger le PDF ? La saisie sera effacée.')) onClose();
    };
    function input(field) {
        const props = {
            value: values[field.name] ?? companyDefaults[field.name] ?? '',
            onChange: event => { const val = event.target.value; setExported(false); setValues(prev => ({ ...prev, [field.name]: val })); },
            maxLength: field.maxLength || 90,
        };
        return <label className="srp-gas-input" key={field.name}>
            <span>{field.label}</span>
            {field.multiline ? <textarea {...props} rows="3" /> :
                <input {...props} type={field.date ? 'date' : 'text'} inputMode={field.numeric ? 'decimal' : undefined} />}
        </label>;
    }
    async function exportPdf(saveInPortal = false) {
        setNotice('');
        if (rawCo && (!Number.isFinite(co) || co < 0)) { go(2); setNotice('Saisis une valeur de CO ambiant en ppm, ou laisse le champ vide si la mesure n’a pas été faite.'); return; }
        if (!dirty) { setNotice('Saisis au moins une information, ou télécharge le modèle vierge.'); return; }
        setBusy(true);
        try {
            const response = await fetch(GAS_FORM_PDF);
            if (!response.ok) throw new Error('Modèle indisponible');
            const data = await makeGasCertificate(await response.arrayBuffer(), { ...companyDefaults, ...values }, controls, signatures);
            const file = new File([data], 'SRP_Attestation_entretien_gaz_PRO.pdf', { type: 'application/pdf' });
            if (saveInPortal) {
                onPrepareSave(file, values['Commanditaire'] || '', values['Date visite'] || '');
                return;
            }
            const url = URL.createObjectURL(file);
            const link = document.createElement('a');
            link.href = url; link.download = 'SRP_Attestation_entretien_gaz_PRO.pdf';
            document.body.appendChild(link); link.click(); link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 10000);
            setExported(true); setNotice('PDF téléchargé. Tu peux ensuite l’ajouter dans « Enregistrer un PDF rempli ».');
        } catch {
            setNotice('Le PDF n’a pas été généré. Vérifie la connexion et évite les emojis dans les champs, puis réessaie. Ta saisie est toujours là.');
        } finally { setBusy(false); }
    }

    return <section className="srp-gas-form" ref={top} aria-labelledby="srp-gas-heading">
        <header className="srp-gas-top">
            <div><h2 id="srp-gas-heading" tabIndex={-1} ref={heading}>Attestation d’entretien chaudière gaz</h2><p>Formulaire à remplir sur place. La saisie reste ici tant que tu ne confirmes pas l’enregistrement.</p></div>
            <button type="button" onClick={close}>Fermer le formulaire</button>
        </header>
        <nav className="srp-gas-steps" aria-label="Étapes de l’attestation">
            {steps.map((step, index) => <button type="button" key={step.title}
                aria-current={page === index ? 'step' : undefined} onClick={() => go(index)}>{index + 1}. {step.title}</button>)}
        </nav>
        {steps[page].sections.map(([title, fields, comments]) =>
            <section key={title} className="srp-gas-section">
                <h3>{title}</h3>
                {page === 1 ? <div className="srp-gas-controls">{fields.map(([name, label, optional]) =>
                    <fieldset key={name}>
                        <legend>{label}</legend>
                        <div className="srp-gas-choices">
                            {choices.filter(([value]) => value !== 'Sans objet' || optional).map(([value, nameLabel]) =>
                                <label key={value}><input type="radio" name={'gas-' + name} value={value}
                                    checked={controls[name] === value}
                                    onChange={() => { setExported(false); setControls(prev => ({ ...prev, [name]: value })); }} />{nameLabel}</label>)}
                            {controls[name] && <button type="button" onClick={() => { setExported(false); setControls(prev => ({ ...prev, [name]: '' })); }}>Effacer</button>}
                        </div>
                    </fieldset>)}</div> : <div className="srp-gas-grid">{fields.map(input)}</div>}
                {comments && <div className="srp-gas-grid">{comments.map(input)}</div>}
                {title === 'Mesures de sécurité' && Number.isFinite(co) && co >= 0 &&
                    <p role="status" className={co >= 10 ? 'srp-gas-warning' : ''}>
                        {co >= 50 ? 'Danger grave et imminent : mettre la chaudière à l’arrêt et rechercher la cause avant remise en service.' :
                            co >= 10 ? 'Anomalie : investigations nécessaires sur le tirage et la ventilation.' : 'CO ambiant inférieur à 10 ppm.'}
                    </p>}
            </section>)}
        <section className="srp-gas-grid" hidden={page !== 2} aria-label="Signatures">
            <Signature label="Signature du technicien" onChange={png => { setExported(false); setSignatures(prev => [png, prev[1]]); }} />
            <Signature label="Signature du client (facultative)" onChange={png => { setExported(false); setSignatures(prev => [prev[0], png]); }} />
        </section>
        <footer className="srp-gas-footer">
            {page > 0 && <button type="button" onClick={() => go(page - 1)}>Précédent</button>}
            {page < 2 && <button type="button" onClick={() => go(page + 1)}>Suivant</button>}
            <a href={GAS_FORM_PDF} download>PDF vierge</a>
            <button type="button" disabled={busy} onClick={() => exportPdf()}>Télécharger le PDF rempli</button>
            <button type="button" className="btn-open-template" disabled={busy} onClick={() => exportPdf(true)}>{busy ? 'Génération…' : 'Enregistrer dans SRP'}</button>
        </footer>
        {notice && <p role="status">{notice}</p>}
    </section>;
}
