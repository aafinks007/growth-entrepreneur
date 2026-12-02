import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableRow } from './SortableRow';
import UploadDropzone from './UploadDropzone';
import { expandZips, kindOf, titleFromName } from '../../lib/collectFiles';

const ProjectsManager = () => {
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clients, setClients] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingKind, setUploadingKind] = useState(null);
  const [isBulk, setIsBulk] = useState(false);
  const [bulk, setBulk] = useState({ category_id: '', client_id: '', business_id: '' });
  const [bulkStatus, setBulkStatus] = useState(null);
  
  const [formData, setFormData] = useState({ 
    id: '', 
    category_id: '', 
    title: '', 
    client_id: '',
    business_id: '',
    image: '', 
    video: '', 
    document: '',
    website_link: ''
  });

  const fetchProjects = async () => {
    setLoading(true);
    const { data: projData, error: projError } = await supabase
      .from('projects')
      .select('*, project_categories(title), clients(name), businesses(name)')
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: false });
      
    const { data: catData } = await supabase.from('project_categories').select('*');
    const { data: clientData } = await supabase.from('clients').select('*');
    const { data: businessData } = await supabase.from('businesses').select('*');
    
    if (projError) {
      console.error('Error fetching projects:', projError);
      alert('Error loading projects: ' + projError.message + '\n\nPlease make sure you ran the SQL script in Supabase!');
    } else {
      setProjects(projData);
    }
    
    if (catData) setCategories(catData);
    if (clientData) setClients(clientData);
    if (businessData) setBusinesses(businessData);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const toggleVisibility = async (project) => {
    const { error } = await supabase
      .from('projects')
      .update({ is_visible: !project.is_visible })
      .eq('id', project.id);
    
    if (!error) fetchProjects();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (!error) fetchProjects();
  };

  const handleEdit = (project) => {
    setFormData({
      id: project.id,
      category_id: project.category_id || '',
      title: project.title || '',
      client_id: project.client_id || '',
      business_id: project.business_id || '',
      image: project.image || '',
      video: project.video || '',
      document: project.document || '',
      website_link: project.website_link || ''
    });
    setIsEditing(true);
    setIsAdding(true);
  };

  // Uploads one file to storage (images/videos are compressed automatically) and returns its public URL
  const uploadToStorage = async (file) => {
    const kind = kindOf(file);
    const ext = kind === 'video' && !/webm$/i.test(file.name) ? 'mp4' : (file.name.split('.').pop() || 'bin').toLowerCase();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
    const { error } = await supabase.storage.from('portfolio-media').upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from('portfolio-media').getPublicUrl(fileName).data.publicUrl;
  };

  const handleFileUpload = async (files, type) => {
    let file = files[0];
    if (!file) return;
    if (kindOf(file) === 'zip') {
      const inside = (await expandZips([file])).filter((f) => kindOf(f) === type);
      if (!inside.length) { alert(`No ${type} found inside this ZIP.`); return; }
      file = inside[0];
    }
    setUploading(true);
    setUploadingKind(type);
    try {
      const url = await uploadToStorage(file);
      setFormData(prev => ({ ...prev, [type]: url, title: prev.title || titleFromName(file.name) }));
    } catch (err) {
      alert('Error uploading file: ' + err.message);
    }
    setUploading(false);
    setUploadingKind(null);
  };

  // Bulk: every image / video / document (also from folders and ZIP files) becomes its own project
  const handleBulkUpload = async (picked) => {
    if (!bulk.category_id) {
      alert('Choose a category for these projects first.');
      return;
    }
    setUploading(true);
    setBulkStatus({ done: 0, total: 0, failed: 0, note: 'Reading files…' });
    let files = [];
    try {
      files = (await expandZips(picked, (note) => setBulkStatus(s => ({ ...s, note }))))
        .filter((f) => ['image', 'video', 'document'].includes(kindOf(f)));
    } catch (err) {
      alert('Could not open the ZIP file: ' + err.message);
    }
    if (!files.length) {
      setUploading(false);
      setBulkStatus(null);
      alert('No images, videos or documents found.');
      return;
    }

    let done = 0, failed = 0;
    setBulkStatus({ done, total: files.length, failed, note: '' });
    for (const file of files) {
      setBulkStatus({ done, total: files.length, failed, note: file.name });
      try {
        const url = await uploadToStorage(file);
        const { error } = await supabase.from('projects').insert([{
          id: `proj_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          title: titleFromName(file.name),
          category_id: parseInt(bulk.category_id),
          client_id: bulk.client_id ? parseInt(bulk.client_id) : null,
          business_id: bulk.business_id ? parseInt(bulk.business_id) : null,
          [kindOf(file)]: url,
        }]);
        if (error) throw error;
        done++;
      } catch (err) {
        console.error('Bulk upload failed for', file.name, err);
        failed++;
      }
      setBulkStatus({ done, total: files.length, failed, note: '' });
    }
    setUploading(false);
    setBulkStatus({ done, total: files.length, failed, note: 'finished' });
    fetchProjects();
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    
    const projectId = isEditing ? formData.id : `proj_${Date.now()}`;
    
    const payload = {
      id: projectId,
      category_id: parseInt(formData.category_id),
      title: formData.title,
      client_id: formData.client_id ? parseInt(formData.client_id) : null,
      business_id: formData.business_id ? parseInt(formData.business_id) : null,
      image: formData.image || null,
      video: formData.video || null,
      document: formData.document || null,
      website_link: formData.website_link || null,
    };

    let error;
    if (isEditing) {
      const res = await supabase.from('projects').update(payload).eq('id', projectId);
      error = res.error;
    } else {
      const res = await supabase.from('projects').insert([payload]);
      error = res.error;
    }

    if (!error) {
      setIsAdding(false);
      setIsEditing(false);
      setFormData({ id: '', category_id: '', title: '', client_id: '', business_id: '', image: '', video: '', document: '', website_link: '' });
      fetchProjects();
    } else {
      alert(error.message);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = projects.findIndex((item) => item.id === active.id);
      const newIndex = projects.findIndex((item) => item.id === over.id);

      const newOrder = arrayMove(projects, oldIndex, newIndex);
      setProjects(newOrder);

      // Update Supabase
      const updates = newOrder.map((proj, index) => ({
        id: proj.id,
        order_index: index,
        title: proj.title, // required fields might be needed depending on RLS or strict mode, but usually just id and the field to update is enough. But upsert needs the whole row. Let's just do individual updates or an RPC. Individual updates is fine for small lists.
      }));
      
      for (const update of updates) {
        await supabase.from('projects').update({ order_index: update.order_index }).eq('id', update.id);
      }
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <h2>Manage Projects</h2>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => { setIsBulk(!isBulk); setBulkStatus(null); }}
            disabled={uploading}
            style={{ background: isBulk ? 'rgba(255,255,255,0.1)' : 'var(--accent)', color: isBulk ? '#fff' : '#000', padding: '0.5rem 1rem', borderRadius: '4px', border: 'none', cursor: uploading ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
          >
            {isBulk ? 'Close Bulk Upload' : 'Bulk Upload'}
          </button>
          <button 
            onClick={() => {
              if (isAdding) {
                setIsAdding(false);
                setIsEditing(false);
                setFormData({ id: '', category_id: '', title: '', client_id: '', image: '', video: '', document: '' });
              } else {
                setIsAdding(true);
              }
            }}
            style={{ background: 'var(--accent)', color: '#000', padding: '0.5rem 1rem', borderRadius: '4px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {isAdding ? 'Cancel' : '+ Add Project'}
          </button>
        </div>
      </div>

      {isBulk && (
        <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', marginBottom: '2rem' }}>
          <h4 style={{ color: 'var(--accent)', marginBottom: '0.25rem' }}>Bulk Upload</h4>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Add many projects at once: select files, a whole folder or a ZIP. Each image, video or PDF becomes one project, named from its file name.
          </p>
          <div className="admin-field-row">
            <div>
              <label className="admin-label">Category *</label>
              <select className="admin-input" value={bulk.category_id} onChange={e => setBulk({ ...bulk, category_id: e.target.value })} disabled={uploading}>
                <option value="">Select Category...</option>
                {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.title}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Client (Optional)</label>
              <select className="admin-input" value={bulk.client_id} onChange={e => setBulk({ ...bulk, client_id: e.target.value })} disabled={uploading}>
                <option value="">No Client</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Business (Optional)</label>
              <select className="admin-input" value={bulk.business_id} onChange={e => setBulk({ ...bulk, business_id: e.target.value })} disabled={uploading}>
                <option value="">No Business</option>
                {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
          </div>
          <UploadDropzone
            kind="bulk"
            multiple
            allowFolder
            accept="image/*,video/*,.pdf,.doc,.docx,.zip,application/zip"
            hint="Images, videos, PDFs, folders or ZIP files. Everything is compressed automatically."
            busy={uploading}
            busyText={bulkStatus?.total ? `Uploading ${bulkStatus.done + bulkStatus.failed + 1} of ${bulkStatus.total}…` : (bulkStatus?.note || 'Reading files…')}
            onFiles={handleBulkUpload}
          />
          {bulkStatus?.total > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <div className="upload-progress"><span style={{ width: `${Math.round(((bulkStatus.done + bulkStatus.failed) / bulkStatus.total) * 100)}%` }} /></div>
              <p style={{ fontSize: '0.9rem', marginTop: '0.5rem', color: bulkStatus.note === 'finished' ? '#34c759' : 'var(--text-secondary)' }}>
                {bulkStatus.note === 'finished'
                  ? `Done: ${bulkStatus.done} project${bulkStatus.done === 1 ? '' : 's'} added${bulkStatus.failed ? `, ${bulkStatus.failed} failed` : ''}.`
                  : `${bulkStatus.done} of ${bulkStatus.total} added${bulkStatus.note ? ` · ${bulkStatus.note}` : ''}`}
              </p>
            </div>
          )}
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleAddSubmit} className="glass-panel" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          
          <div style={{ width: '100%', marginBottom: '1rem' }}>
            <h4 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>Media</h4>
            <div className="upload-grid">
              <UploadDropzone label="Image" kind="image" accept="image/*,.zip" hint="JPG, PNG, WebP (auto-compressed)"
                value={formData.image} busy={uploadingKind === 'image'} onFiles={(f) => handleFileUpload(f, 'image')}
                onClear={() => setFormData(prev => ({ ...prev, image: '' }))} />
              <UploadDropzone label="Video" kind="video" accept="video/*,.zip" hint="MP4, MOV, WebM (auto-compressed)"
                value={formData.video} busy={uploadingKind === 'video'} busyText="Compressing & uploading…" onFiles={(f) => handleFileUpload(f, 'video')}
                onClear={() => setFormData(prev => ({ ...prev, video: '' }))} />
              <UploadDropzone label="Document" kind="document" accept=".pdf,.doc,.docx,.zip" hint="PDF or Word"
                value={formData.document} busy={uploadingKind === 'document'} onFiles={(f) => handleFileUpload(f, 'document')}
                onClear={() => setFormData(prev => ({ ...prev, document: '' }))} />
            </div>
          </div>

          <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', margin: '1rem 0' }} />

          <div style={{ flex: 1, minWidth: 'min(250px, 100%)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Project Title</label>
            <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }} />
          </div>
          <div style={{ flex: 1, minWidth: 'min(200px, 100%)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Category</label>
            <select required value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})} style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
              <option value="">Select Category...</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.title}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 'min(200px, 100%)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Client (Optional)</label>
            <select value={formData.client_id} onChange={e => setFormData({...formData, client_id: e.target.value})} style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
              <option value="">No Client</option>
              {clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 'min(200px, 100%)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Business (Optional)</label>
            <select value={formData.business_id} onChange={e => setFormData({...formData, business_id: e.target.value})} style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
              <option value="">No Business</option>
              {businesses.map(business => <option key={business.id} value={business.id}>{business.name}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 'min(250px, 100%)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Live Website Link (Optional)</label>
            <input type="url" placeholder="https://example.com" value={formData.website_link} onChange={e => setFormData({...formData, website_link: e.target.value})} style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }} />
          </div>
          
          <div style={{ width: '100%', marginTop: '1rem' }}>
            <button type="submit" disabled={uploading} style={{ background: 'var(--accent)', color: '#000', padding: '0.8rem 2rem', borderRadius: '4px', border: 'none', cursor: uploading ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>
              {isEditing ? 'Save Changes' : 'Save Project'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p>Loading projects...</p>
      ) : (
        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--accent)' }}>
                <th style={{ padding: '1rem', width: '40px' }}></th>
                <th style={{ padding: '1rem' }}>Preview</th>
                <th style={{ padding: '1rem' }}>Title</th>
                <th style={{ padding: '1rem' }}>Category</th>
                <th style={{ padding: '1rem' }}>Client</th>
                <th style={{ padding: '1rem' }}>Business</th>
                <th style={{ padding: '1rem' }}>Actions</th>
              </tr>
            </thead>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={projects.map(p => p.id)} strategy={verticalListSortingStrategy}>
                <tbody>
                  {projects.map(project => (
                    <SortableRow key={project.id} id={project.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '1rem' }}>
                        {project.video ? (
                          <video src={project.video} muted playsInline preload="metadata" style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        ) : project.image ? (
                          <img src={project.image} style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        ) : project.document ? (
                          <div style={{ width: '60px', height: '40px', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                          </div>
                        ) : project.website_link ? (
                          <div style={{ width: '60px', height: '40px', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                          </div>
                        ) : (
                          <div style={{ width: '60px', height: '40px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }} />
                        )}
                      </td>
                      <td style={{ padding: '1rem', fontWeight: '500' }}>{project.title}</td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{project.project_categories?.title || 'Unknown'}</td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{project.clients?.name || '-'}</td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{project.businesses?.name || '-'}</td>
                      <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <button 
                          onClick={() => toggleVisibility(project)}
                          title={project.is_visible ? "Hide Project" : "Show Project"}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: project.is_visible ? '#34c759' : '#ff3b30', display: 'flex', alignItems: 'center', padding: '0.5rem' }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            {project.is_visible ? (
                              <>
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                <circle cx="12" cy="12" r="3"></circle>
                              </>
                            ) : (
                              <>
                                <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"></path>
                                <line x1="1" y1="1" x2="23" y2="23"></line>
                              </>
                            )}
                          </svg>
                        </button>
                        <button 
                          onClick={() => handleEdit(project)}
                          style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDelete(project.id)}
                          style={{ background: 'rgba(255,59,48,0.1)', color: '#ff3b30', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Delete
                        </button>
                      </td>
                    </SortableRow>
                  ))}
                </tbody>
              </SortableContext>
            </DndContext>
          </table>
        </div>
      )}
    </div>
  );
};

export default ProjectsManager;
