import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { ImportPreviewResult, FieldMappingPreset } from '../../types'
import * as XLSX from 'xlsx'

interface ImportPreviewProps {
  preview: ImportPreviewResult
  fileData: any[]
  projectId: string
  onConfirm: () => void
  onCancel: () => void
  onPreviewUpdate: (preview: ImportPreviewResult) => void
}

const fieldOptions = [
  { value: '', label: '- 忽略 -' },
  { value: 'couponCode', label: '券码' },
  { value: 'workName', label: '作品名称' },
  { value: 'chapter', label: '章节' },
  { value: 'channel', label: '渠道' },
  { value: 'claimedAt', label: '领取时间' },
  { value: 'readAt', label: '阅读时间' },
  { value: 'userId', label: '用户ID' },
]

export default function ImportPreview({
  preview,
  fileData,
  projectId,
  onConfirm,
  onCancel,
  onPreviewUpdate,
}: ImportPreviewProps) {
  const { previewImport, saveFieldMappingPreset, autoMatchPreset, getFieldMappingPresets, deleteFieldMappingPreset } = useAppStore()

  const [editingMapping, setEditingMapping] = useState(false)
  const [customMapping, setCustomMapping] = useState<Record<string, string>>({ ...preview.fieldMapping })
  const [presetName, setPresetName] = useState('')
  const [presetPlatform, setPresetPlatform] = useState('')
  const [showSavePreset, setShowSavePreset] = useState(false)
  const [showPresetList, setShowPresetList] = useState(false)

  const canImport = useMemo(() => preview.validRows > 0, [preview])

  const presets = getFieldMappingPresets()

  const detectedFieldLabels: Record<string, string> = {
    couponCode: '券码',
    workName: '作品名称',
    chapter: '章节',
    channel: '渠道',
    claimedAt: '领取时间',
    readAt: '阅读时间',
    userId: '用户ID',
  }

  const handleApplyPreset = (preset: FieldMappingPreset) => {
    const newMapping = { ...customMapping }
    for (const [from, to] of Object.entries(preset.fieldMapping)) {
      const detectedKey = Object.keys(customMapping).find(
        (k) => k.toLowerCase().replace(/[\s\-_]/g, '') === from.toLowerCase().replace(/[\s\-_]/g, '')
      )
      if (detectedKey) {
        newMapping[detectedKey] = to
      }
    }
    setCustomMapping(newMapping)
    applyMapping(newMapping)
    setShowPresetList(false)
  }

  const handleAutoMatch = () => {
    const detected = Object.keys(preview.fieldMapping)
    const matched = autoMatchPreset(detected)
    if (matched) {
      handleApplyPreset(matched)
    } else {
      alert('未找到匹配的映射方案')
    }
  }

  const handleMappingChange = (originalCol: string, newTarget: string) => {
    const updated = { ...customMapping }
    if (newTarget === '') {
      delete updated[originalCol]
    } else {
      updated[originalCol] = newTarget
    }
    setCustomMapping(updated)
  }

  const applyMapping = (mapping: Record<string, string>) => {
    const existingCodes = useAppStore
      .getState()
      .couponDetails.filter((d) => d.projectId === projectId)
      .map((d) => d.couponCode)
    const newPreview = previewImport(fileData, preview.fileName, projectId, existingCodes, mapping)
    onPreviewUpdate(newPreview)
    setEditingMapping(false)
  }

  const handleRePreview = () => {
    applyMapping(customMapping)
  }

  const handleSavePreset = () => {
    if (!presetName.trim()) {
      alert('请输入方案名称')
      return
    }
    saveFieldMappingPreset({
      name: presetName.trim(),
      platformName: presetPlatform.trim() || undefined,
      fieldMapping: { ...customMapping },
    })
    setShowSavePreset(false)
    setPresetName('')
    setPresetPlatform('')
  }

  const handleExportProblemList = () => {
    if (preview.skippedRows.length === 0) {
      alert('没有跳过记录需要导出')
      return
    }
    const exportData = preview.skippedRows.map((row) => ({
      '原始行号': row.rowIndex + 2,
      '券码': row.couponCode || '',
      '已识别字段': Object.entries(row.identifiedFields)
        .map(([k, v]) => `${detectedFieldLabels[k] || k}:${v}`)
        .join('；'),
      '缺失字段': row.missingFields.join('、'),
      '跳过原因': row.skipReason,
    }))
    const ws = XLSX.utils.json_to_sheet(exportData)
    ws['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 40 }, { wch: 30 }, { wch: 30 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '问题清单')
    XLSX.writeFile(wb, `${preview.fileName}_问题清单.xlsx`)
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal import-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>导入预览确认</h3>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>

        <div className="modal-body">
          <div className="preview-file-info">
            <span className="file-icon">📄</span>
            <div>
              <div className="file-name">{preview.fileName}</div>
              <div className="file-meta">
                共 {preview.totalRows} 行数据，可有效导入 {preview.validRows} 行
                {preview.skippedRows.length > 0 && `，${preview.skippedRows.length} 行将被跳过`}
              </div>
            </div>
          </div>

          <div className="preview-stats">
            <div className="preview-stat-item success">
              <div className="preview-stat-value">{preview.validRows}</div>
              <div className="preview-stat-label">有效行数</div>
            </div>
            <div className="preview-stat-item warning">
              <div className="preview-stat-value">{preview.duplicateInFile.length}</div>
              <div className="preview-stat-label">文件内重复</div>
            </div>
            <div className="preview-stat-item danger">
              <div className="preview-stat-value">{preview.duplicateInSystem.length}</div>
              <div className="preview-stat-label">系统内重复</div>
            </div>
            <div className="preview-stat-item info">
              <div className="preview-stat-value">{preview.skippedRows.length}</div>
              <div className="preview-stat-label">被跳过行</div>
            </div>
          </div>

          {preview.missingFields.length > 0 && (
            <div className="preview-alert danger">
              <div className="alert-title">⚠️ 缺失必要字段</div>
              <div className="alert-content">
                以下字段未在文件中找到：
                <ul>
                  {preview.missingFields.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            </div>
          )}

          {preview.skippedRows.length > 0 && (
            <div className="preview-alert warning">
              <div className="alert-title">⚠️ 跳过行详情</div>
              <div className="alert-content">
                <table className="data-table data-table-sm skipped-table-preview">
                  <thead>
                    <tr>
                      <th>原始行号</th>
                      <th>券码</th>
                      <th>缺失字段</th>
                      <th>跳过原因</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.skippedRows.slice(0, 10).map((row) => (
                      <tr key={row.rowIndex}>
                        <td>第 {row.rowIndex + 2} 行</td>
                        <td className="code-col">{row.couponCode || '-'}</td>
                        <td>
                          {row.missingFields.map((f) => (
                            <span key={f} className="tag tag-danger" style={{ marginRight: 4 }}>{f}</span>
                          ))}
                        </td>
                        <td className="note-col">{row.skipReason}</td>
                      </tr>
                    ))}
                    {preview.skippedRows.length > 10 && (
                      <tr>
                        <td colSpan={4} className="empty-cell">
                          ...共 {preview.skippedRows.length} 条跳过记录
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <button className="btn btn-sm btn-secondary" style={{ marginTop: 8 }} onClick={handleExportProblemList}>
                  导出问题清单 ({preview.skippedRows.length} 条)
                </button>
              </div>
            </div>
          )}

          <div className="preview-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4>识别到的字段映射</h4>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-sm btn-secondary" onClick={handleAutoMatch} disabled={presets.length === 0}>
                  自动匹配方案
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowPresetList(!showPresetList)}>
                  已保存方案 ({presets.length})
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => setEditingMapping(!editingMapping)}>
                  {editingMapping ? '完成调整' : '调整映射'}
                </button>
              </div>
            </div>

            {showPresetList && presets.length > 0 && (
              <div className="preset-list">
                {presets.map((p) => (
                  <div key={p.id} className="preset-item">
                    <span className="preset-name">{p.name}</span>
                    {p.platformName && <span className="preset-platform">{p.platformName}</span>}
                    <button className="btn-link" onClick={() => handleApplyPreset(p)}>套用</button>
                    <button className="btn-link text-red" onClick={() => deleteFieldMappingPreset(p.id)}>删除</button>
                  </div>
                ))}
              </div>
            )}

            <div className="field-mapping-list">
              {editingMapping ? (
                Object.entries(customMapping).map(([source, target]) => (
                  <div key={source} className="field-mapping-item field-mapping-edit">
                    <span className="field-source">{source}</span>
                    <span className="field-arrow">→</span>
                    <select
                      className="form-select-sm"
                      value={target}
                      onChange={(e) => handleMappingChange(source, e.target.value)}
                    >
                      {fieldOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                ))
              ) : (
                Object.entries(preview.fieldMapping).length > 0 ? (
                  Object.entries(preview.fieldMapping).map(([source, target]) => (
                    <div key={source} className="field-mapping-item">
                      <span className="field-source">{source}</span>
                      <span className="field-arrow">→</span>
                      <span className="field-target">{detectedFieldLabels[target] || target}</span>
                    </div>
                  ))
                ) : (
                  <div className="empty-mapping">未识别到可映射字段</div>
                )
              )}
            </div>

            {editingMapping && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'center' }}>
                <button className="btn btn-sm btn-primary" onClick={handleRePreview}>
                  重新预览
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => setShowSavePreset(true)}>
                  保存为方案
                </button>
              </div>
            )}
          </div>

          {preview.duplicateInFile.length > 0 && (
            <div className="preview-section">
              <h4>文件内重复券码（示例前10条）</h4>
              <div className="duplicate-list">
                {preview.duplicateInFile.slice(0, 10).map((code) => (
                  <span key={code} className="duplicate-code">{code}</span>
                ))}
                {preview.duplicateInFile.length > 10 && (
                  <span className="duplicate-more">...等 {preview.duplicateInFile.length} 条</span>
                )}
              </div>
            </div>
          )}

          {preview.duplicateInSystem.length > 0 && (
            <div className="preview-section">
              <h4>与系统已有重复的券码（示例前10条）</h4>
              <div className="duplicate-list">
                {preview.duplicateInSystem.slice(0, 10).map((code) => (
                  <span key={code} className="duplicate-code">{code}</span>
                ))}
                {preview.duplicateInSystem.length > 10 && (
                  <span className="duplicate-more">...等 {preview.duplicateInSystem.length} 条</span>
                )}
              </div>
            </div>
          )}

          <div className="preview-section">
            <h4>数据预览（前5条）</h4>
            <div className="sample-table-wrapper">
              <table className="sample-table">
                <thead>
                  <tr>
                    <th>券码</th>
                    <th>章节</th>
                    <th>渠道</th>
                    <th>用户ID</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.parsedData.slice(0, 5).map((row, idx) => (
                    <tr key={idx}>
                      <td className="coupon-code">{row.couponCode}</td>
                      <td>{row.chapter || '-'}</td>
                      <td>{row.channel || '-'}</td>
                      <td>{row.userId || '-'}</td>
                      <td>
                        {row.isDuplicate ? (
                          <span className="status-tag status-warning">重复</span>
                        ) : row.couponCode && row.chapter && row.channel ? (
                          <span className="status-tag status-success">有效</span>
                        ) : (
                          <span className="status-tag status-danger">缺失字段</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="preview-tip">
            <strong>导入提示：</strong>
            <ul>
              <li>重复券码将被标记为"待复核"，需人工确认是否纳入结算</li>
              <li>缺失关键字段的记录将被跳过（行号对应原始文件行），不会写入系统</li>
              <li>可调整字段映射后重新预览，或保存映射方案供下次自动套用</li>
            </ul>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>取消</button>
          {preview.skippedRows.length > 0 && (
            <button className="btn btn-secondary" onClick={handleExportProblemList}>
              导出问题清单
            </button>
          )}
          <button className="btn btn-primary" onClick={onConfirm} disabled={!canImport}>
            确认导入 {preview.validRows} 条
          </button>
        </div>

        {showSavePreset && (
          <div className="modal-mask inner-mask" onClick={() => setShowSavePreset(false)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">保存映射方案</h3>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">方案名称</label>
                  <input
                    className="form-input"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="如：XX平台标准表头"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">平台名称（可选）</label>
                  <input
                    className="form-input"
                    value={presetPlatform}
                    onChange={(e) => setPresetPlatform(e.target.value)}
                    placeholder="如：抖音、微信"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-default" onClick={() => setShowSavePreset(false)}>取消</button>
                <button className="btn btn-primary" onClick={handleSavePreset}>保存</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
