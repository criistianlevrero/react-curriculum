const shortMonthNames = {
    en: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
    es: ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"],
}

// Site texts that are not content, by resume language.
const strings = {
    en: { profile: "Profile", qualifications: "Qualifications", experience: "Work experience", sourceCode: "Check out the source code" },
    es: { profile: "Perfil", qualifications: "Habilidades", experience: "Experiencia laboral", sourceCode: "Mirá el código fuente" },
}

export const supportedLanguage = (language) => (language in strings ? language : "en")

export const getStrings = (language) => strings[supportedLanguage(language)]

export function getMonthYear(dateString, language) {
    const date = new Date(dateString)
    return `${shortMonthNames[supportedLanguage(language)][date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

export function getYear(dateString) {
    return new Date(dateString).getUTCFullYear()
}
