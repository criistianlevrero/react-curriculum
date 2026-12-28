// Adds an optional section to `personalData`, shown after the profile when
// `motivation` has content: a cover text for a specific application.
module.exports = function (migration) {
  const personalData = migration.editContentType('personalData')

  personalData.createField('motivationTitle').name('Motivation title').type('Symbol')

  personalData.createField('motivation').name('Motivation').type('RichText')

  personalData.changeFieldControl('motivationTitle', 'builtin', 'singleLine', {
    helpText: 'Title of the section shown after the profile.',
  })
  personalData.changeFieldControl('motivation', 'builtin', 'richTextEditor', {
    helpText: 'Optional. The section is hidden when empty.',
  })
}
