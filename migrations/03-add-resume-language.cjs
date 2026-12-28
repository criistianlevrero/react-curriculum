// Adds `language` to `resume`: the language of the site's own texts (section
// titles, month names). Resumes without it are shown in English.
module.exports = function (migration) {
  const resume = migration.editContentType('resume')

  resume
    .createField('language')
    .name('Language')
    .type('Symbol')
    .validations([{ in: ['en', 'es'] }])

  resume.changeFieldControl('language', 'builtin', 'dropdown', {
    helpText: 'Language of the section titles and dates. Empty means English.',
  })
}
