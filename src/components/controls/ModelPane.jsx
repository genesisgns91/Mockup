import { ModelPickerModal, ModelBrowser, thumbUrl } from '../ModelPicker.jsx'
import { TabSection } from './Section.jsx'


export function ModelPane({
  activeModel,
  currentTab,
  modelCount,
  modelId,
  modelsByGroup,
  pickerOpen,
  setModelId,
  setPickerOpen,
  tabbed,
}) {
  return (
    <TabSection
    mobileTab={currentTab}
    tabbed={tabbed}
    id="model"
    step={1}
    totalSteps={4}
    iconName="cube"
    icon="◆"
    title="Modelo"
    description="Escolha a peça que aparece em 3D ao lado."
  >

    {/* selecionado: linha compacta, para a galeria começar logo abaixo */}
    <div className="model-current">

      <span className="model-current-thumb" key={activeModel.id}>
        <img src={thumbUrl(activeModel.id)} alt="" />
      </span>

      <div className="model-current-info">
        <small>{activeModel.group} · selecionado</small>
        <strong>{activeModel.name}</strong>
        <span>
          {activeModel.printZones.length}
          {activeModel.printZones.length > 1 ? ' áreas de arte' : ' área de arte'}
          {' · '}
          {activeModel.colorParts.length}
          {activeModel.colorParts.length > 1 ? ' partes com cor' : ' parte com cor'}
        </span>
      </div>

      <button
        type="button"
        className="model-expand-btn"
        onClick={() => setPickerOpen(true)}
        title="Abrir a galeria em tela cheia"
        aria-label="Abrir a galeria em tela cheia"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
        </svg>
      </button>

    </div>

    <ModelBrowser
      layout="inline"
      modelsByGroup={modelsByGroup}
      activeModelId={modelId}
      onSelect={setModelId}
      initialGroup={activeModel.group}
    />

    {pickerOpen && (

      <ModelPickerModal
        modelsByGroup={modelsByGroup}
        activeModelId={modelId}
        onSelect={(id) => {
          setModelId(id)
          setPickerOpen(false)
        }}
        onClose={() => setPickerOpen(false)}
      />

    )}

  </TabSection>
  )
}
