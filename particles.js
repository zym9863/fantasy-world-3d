class Particle {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Default options
    this.options = {
      count: options.count || 50,
      size: options.size || { min: 1, max: 3 },
      speed: options.speed || { min: 0.1, max: 0.5 },
      color: options.color || '#ffffff',
      opacity: options.opacity || { min: 0.1, max: 0.7 },
      connected: options.connected !== undefined ? options.connected : true,
      connectionDistance: options.connectionDistance || 100,
      connectionOpacity: options.connectionOpacity || 0.5
    };
    
    this.particles = [];
    this.animationFrame = null;
    this.resizeTimeout = null;
    
    this.init();
    this.bindEvents();
  }
  
  init() {
    this.resizeCanvas();
    this.createParticles();
    this.animate();
  }
  
  bindEvents() {
    window.addEventListener('resize', () => {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = setTimeout(() => {
        this.resizeCanvas();
        this.createParticles();
      }, 200);
    });
  }
  
  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
  
  createParticles() {
    this.particles = [];
    
    for (let i = 0; i < this.options.count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        size: Math.random() * (this.options.size.max - this.options.size.min) + this.options.size.min,
        speedX: (Math.random() - 0.5) * (this.options.speed.max - this.options.speed.min) + this.options.speed.min,
        speedY: (Math.random() - 0.5) * (this.options.speed.max - this.options.speed.min) + this.options.speed.min,
        opacity: Math.random() * (this.options.opacity.max - this.options.opacity.min) + this.options.opacity.min
      });
    }
  }
  
  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Update and draw particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      
      // Update position
      p.x += p.speedX;
      p.y += p.speedY;
      
      // Boundary check
      if (p.x < 0 || p.x > this.canvas.width) p.speedX *= -1;
      if (p.y < 0 || p.y > this.canvas.height) p.speedY *= -1;
      
      // Draw particle
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fillStyle = this.options.color;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.fill();
    }
    
    // Draw connections
    if (this.options.connected) {
      for (let i = 0; i < this.particles.length; i++) {
        for (let j = i + 1; j < this.particles.length; j++) {
          const p1 = this.particles[i];
          const p2 = this.particles[j];
          
          const distance = Math.sqrt(
            Math.pow(p1.x - p2.x, 2) + 
            Math.pow(p1.y - p2.y, 2)
          );
          
          if (distance < this.options.connectionDistance) {
            this.ctx.beginPath();
            this.ctx.moveTo(p1.x, p1.y);
            this.ctx.lineTo(p2.x, p2.y);
            this.ctx.strokeStyle = this.options.color;
            this.ctx.globalAlpha = this.options.connectionOpacity * (1 - distance / this.options.connectionDistance);
            this.ctx.stroke();
          }
        }
      }
    }
    
    this.ctx.globalAlpha = 1;
    this.animationFrame = requestAnimationFrame(() => this.animate());
  }
  
  destroy() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    
    window.removeEventListener('resize', this.resizeCanvas);
    this.particles = [];
  }
}

// Export for use in other files
window.Particle = Particle;
